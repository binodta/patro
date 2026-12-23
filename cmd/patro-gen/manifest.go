package main

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
)

// manifestFile is manifest.json: the files the app downloads to update its
// data without a release (.arch/0004), each with its sha256. The version is a
// hash of the list, so it changes exactly when a file does and the output
// stays deterministic. It names a data set; the revision orders them, so an app
// that ships newer data than the site never goes back to the site's.
type manifestFile struct {
	Schema   int            `json:"schema"`
	Version  string         `json:"version"`
	Revision int            `json:"revision"`
	Files    []manifestItem `json:"files"`
}

type manifestItem struct {
	Path   string `json:"path"`
	SHA256 string `json:"sha256"`
	Bytes  int    `json:"bytes"`
}

// writeData writes one file the app reads and records it in the manifest.
func (m *manifestFile) writeData(out, path string, v any) error {
	raw, err := encodeJSON(path, v)
	if err != nil {
		return err
	}
	sum := sha256.Sum256(raw)
	m.Files = append(m.Files, manifestItem{Path: path, SHA256: hex.EncodeToString(sum[:]), Bytes: len(raw)})
	return writeFile(filepath.Join(out, filepath.FromSlash(path)), raw)
}

// seal sets the version from the files written so far, and the revision from
// the manifest being replaced: the same for the same files, one more for new
// ones. The first manifest is revision 1.
func (m *manifestFile) seal(old manifestFile) {
	h := sha256.New()
	for _, f := range m.Files {
		fmt.Fprintf(h, "%s %s\n", f.Path, f.SHA256)
	}
	m.Version = hex.EncodeToString(h.Sum(nil))[:16]
	m.Revision = max(old.Revision, 1)
	if old.Version != "" && old.Version != m.Version {
		m.Revision = old.Revision + 1
	}
}

// readManifest reads the manifest in out, or an empty one if there is none yet.
func readManifest(out string) (manifestFile, error) {
	var m manifestFile
	raw, err := os.ReadFile(filepath.Join(out, "manifest.json"))
	if errors.Is(err, fs.ErrNotExist) {
		return m, nil
	}
	if err != nil {
		return m, err
	}
	if err := json.Unmarshal(raw, &m); err != nil {
		return m, fmt.Errorf("read the last manifest.json: %w", err)
	}
	return m, nil
}
