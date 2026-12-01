//go:build !windows

package main

import "github.com/wailsapp/wails/v3/pkg/application"

func newMainWindow(app *application.App, _ string, options application.WebviewWindowOptions) {
	app.Window.NewWithOptions(options)
}
