package web

import (
	"embed"
	"io/fs"
)

//go:embed all:dist
var build embed.FS

func Frontend() (fs.FS, error) {
	return fs.Sub(build, "dist")
}
