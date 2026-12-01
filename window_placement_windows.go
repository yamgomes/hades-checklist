package main

import (
	"encoding/json"
	"log"
	"os"
	"path/filepath"
	"sync"
	"unsafe"

	"github.com/wailsapp/wails/v3/pkg/application"
	"github.com/wailsapp/wails/v3/pkg/events"
	"github.com/wailsapp/wails/v3/pkg/w32"
)

func newMainWindow(app *application.App, path string, options application.WebviewWindowOptions) {
	var saved w32.WINDOWPLACEMENT
	data, err := os.ReadFile(path)
	hasPlacement := err == nil && json.Unmarshal(data, &saved) == nil &&
		saved.RcNormalPosition.Right > saved.RcNormalPosition.Left &&
		saved.RcNormalPosition.Bottom > saved.RcNormalPosition.Top
	options.Hidden = hasPlacement
	window := app.Window.NewWithOptions(options)

	if hasPlacement {
		saved.Length = uint32(unsafe.Sizeof(saved))
		// Reopen a minimized window at its normal bounds so it is visible.
		if saved.ShowCmd != w32.SW_SHOWMAXIMIZED {
			saved.ShowCmd = w32.SW_SHOWNORMAL
		}
		saved.Flags = 0

		restore := sync.OnceFunc(func() {
			application.InvokeSync(func() {
				hwnd := w32.HWND(uintptr(window.NativeWindow()))
				if !w32.SetWindowPlacement(hwnd, &saved) {
					log.Print("could not restore window placement")
				}
			})
			window.Show()
		})
		window.RegisterHook(events.Windows.WebViewNavigationCompleted, func(*application.WindowEvent) {
			restore()
		})
	}

	window.RegisterHook(events.Common.WindowClosing, func(*application.WindowEvent) {
		var current w32.WINDOWPLACEMENT
		current.Length = uint32(unsafe.Sizeof(current))
		hwnd := w32.HWND(uintptr(window.NativeWindow()))
		if !w32.GetWindowPlacement(hwnd, &current) {
			log.Print("could not read window placement")
			return
		}
		if err := saveWindowPlacement(path, current); err != nil {
			log.Printf("could not save window placement: %v", err)
		}
	})
}

func saveWindowPlacement(path string, placement w32.WINDOWPLACEMENT) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	file, err := os.CreateTemp(dir, "window-placement-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())

	writeErr := json.NewEncoder(file).Encode(placement)
	closeErr := file.Close()
	if writeErr != nil {
		return writeErr
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(file.Name(), path)
}
