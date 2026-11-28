package main

import (
	"bufio"
	"bytes"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"testing"
	"time"
)

const inFlightPause = 300 * time.Millisecond

type serverProcess struct {
	command *exec.Cmd
	output  *bytes.Buffer
	exited  chan error
}

func startServer(t *testing.T, env ...string) serverProcess {
	t.Helper()
	binary := filepath.Join(t.TempDir(), "server")
	if out, err := exec.Command("go", "build", "-o", binary, ".").CombinedOutput(); err != nil {
		t.Fatalf("building the server: %v\n%s", err, out)
	}
	process := serverProcess{exec.Command(binary), &bytes.Buffer{}, make(chan error, 1)}
	process.command.Env = append(os.Environ(), env...)
	process.command.Stdout = process.output
	process.command.Stderr = process.output
	if err := process.command.Start(); err != nil {
		t.Fatalf("starting the server: %v", err)
	}
	go func() { process.exited <- process.command.Wait() }()
	t.Cleanup(func() { _ = process.command.Process.Kill() })
	return process
}

func TestServerRefusesToStartWithAnInvalidConfigurationValue(t *testing.T) {
	cases := []struct{ variable, value string }{
		{"PORT", "not-a-port"},
		{"MAX_BODY_BYTES", "-1"},
	}
	for _, tc := range cases {
		t.Run(tc.variable, func(t *testing.T) {
			process := startServer(t, "PORT="+freePort(t), tc.variable+"="+tc.value)
			select {
			case err := <-process.exited:
				if err == nil {
					t.Errorf("the server exited with status 0, want a failure\n%s", process.output)
				}
				if !strings.Contains(process.output.String(), tc.variable) {
					t.Errorf("the message does not name %s:\n%s", tc.variable, process.output)
				}
			case <-time.After(startTimeout):
				t.Fatalf("the server kept running with %s=%s", tc.variable, tc.value)
			}
		})
	}
}

func TestServerFinishesAnInFlightRequestBeforeExitingOnSIGTERM(t *testing.T) {
	port := freePort(t)
	addr := net.JoinHostPort("127.0.0.1", port)
	process := startServer(t, "PORT="+port)
	waitUntilListening(t, addr, process.exited, process.output)

	conn, err := net.Dial("tcp", addr)
	if err != nil {
		t.Fatalf("connecting: %v", err)
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(shutdownTimeout))
	const body = `{"a":"0.1","b":"0.2"}`
	const sentFirst = 10
	head := "POST /api/v1/add HTTP/1.1\r\nHost: " + addr + "\r\nContent-Type: application/json\r\n" +
		fmt.Sprintf("Content-Length: %d\r\nConnection: close\r\n\r\n", len(body))
	if _, err := io.WriteString(conn, head+body[:sentFirst]); err != nil {
		t.Fatalf("sending the first part of the request: %v", err)
	}

	time.Sleep(inFlightPause)
	if err := process.command.Process.Signal(syscall.SIGTERM); err != nil {
		t.Fatalf("sending SIGTERM: %v", err)
	}
	time.Sleep(inFlightPause)

	if _, err := io.WriteString(conn, body[sentFirst:]); err != nil {
		t.Fatalf("sending the rest of the request after SIGTERM: %v", err)
	}
	response, err := http.ReadResponse(bufio.NewReader(conn), nil)
	if err != nil {
		t.Fatalf("the in-flight request got no response: %v\n%s", err, process.output)
	}
	defer response.Body.Close()
	answer, _ := io.ReadAll(response.Body)
	if response.StatusCode != http.StatusOK || !strings.Contains(string(answer), `"0.3"`) {
		t.Errorf("got status %d and body %s, want 200 with the result 0.3", response.StatusCode, answer)
	}

	select {
	case err := <-process.exited:
		if err != nil {
			t.Errorf("the server did not exit cleanly after SIGTERM: %v\n%s", err, process.output)
		}
	case <-time.After(shutdownTimeout):
		t.Fatalf("the server is still running %s after SIGTERM\n%s", shutdownTimeout, process.output)
	}
}
