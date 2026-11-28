package main

import (
	"bytes"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"testing"
	"time"
)

const (
	startTimeout    = 10 * time.Second
	shutdownTimeout = 10 * time.Second
)

// The criterion is about the real process and the real signal, so the test
// builds the binary and interrupts it instead of calling into the package.
func TestServerStartsAndShutsDownCleanlyOnSIGINT(t *testing.T) {
	binary := filepath.Join(t.TempDir(), "server")
	if out, err := exec.Command("go", "build", "-o", binary, ".").CombinedOutput(); err != nil {
		t.Fatalf("building the server: %v\n%s", err, out)
	}

	port := freePort(t)
	var output bytes.Buffer
	server := exec.Command(binary)
	server.Env = append(os.Environ(), "PORT="+port)
	server.Stdout = &output
	server.Stderr = &output
	if err := server.Start(); err != nil {
		t.Fatalf("starting the server: %v", err)
	}
	exited := make(chan error, 1)
	go func() { exited <- server.Wait() }()
	t.Cleanup(func() { _ = server.Process.Kill() })

	waitUntilListening(t, net.JoinHostPort("127.0.0.1", port), exited, &output)

	if err := server.Process.Signal(os.Interrupt); err != nil {
		t.Fatalf("sending SIGINT: %v", err)
	}

	select {
	case err := <-exited:
		if err != nil {
			t.Fatalf("server did not exit cleanly after SIGINT: %v\n%s", err, output.String())
		}
	case <-time.After(shutdownTimeout):
		t.Fatalf("server still running %s after SIGINT\n%s", shutdownTimeout, output.String())
	}
}

func freePort(t *testing.T) string {
	t.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatalf("finding a free port: %v", err)
	}
	defer listener.Close()
	return strconv.Itoa(listener.Addr().(*net.TCPAddr).Port)
}

func waitUntilListening(t *testing.T, addr string, exited <-chan error, output *bytes.Buffer) {
	t.Helper()
	deadline := time.Now().Add(startTimeout)
	for time.Now().Before(deadline) {
		select {
		case err := <-exited:
			t.Fatalf("server exited before accepting connections: %v\n%s", err, output.String())
		default:
		}
		conn, err := net.DialTimeout("tcp", addr, 200*time.Millisecond)
		if err == nil {
			conn.Close()
			return
		}
		time.Sleep(50 * time.Millisecond)
	}
	t.Fatalf("server did not accept connections on %s within %s", addr, startTimeout)
}
