package main

import (
	"embed"
	"log"
	"net/http"
	"os"
	"path/filepath"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed dist
var assets embed.FS

func main() {
	localData, err := os.UserCacheDir()
	if err != nil {
		log.Fatal(err)
	}
	appData := filepath.Join(localData, "app.hadeschecklist.codice.wails")

	app := application.New(application.Options{
		Name:        "The Fated Checklist",
		Description: "Checklist de Hades I com progresso salvo localmente.",
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
			Middleware: func(next http.Handler) http.Handler {
				return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					if os.Getenv("FRONTEND_DEVSERVER_URL") == "" {
						w.Header().Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'")
					}
					next.ServeHTTP(w, r)
				})
			},
		},
		Windows: application.WindowsOptions{
			WebviewUserDataPath: filepath.Join(appData, "WebView2"),
		},
		Mac: application.MacOptions{ApplicationShouldTerminateAfterLastWindowClosed: true},
	})

	newMainWindow(app, filepath.Join(appData, "window-placement.json"), application.WebviewWindowOptions{
		Title:            "The Fated Checklist - Hades I",
		Width:            1180,
		Height:           820,
		MinWidth:         380,
		MinHeight:        540,
		BackgroundColour: application.NewRGB(24, 20, 25),
		URL:              "/",
	})

	if err := app.Run(); err != nil {
		log.Fatal(err)
	}
}
