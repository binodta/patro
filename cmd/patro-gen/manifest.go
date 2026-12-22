package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"path/filepath"
)

// manifestFile is manifest.json: the files the app downloads to update its
// data without a release (.arch/0004), each with its sha256. The version is a
// hash of the list, so it changes exactly when a file does and the output
// stays deterministic. It names a data set; it does not order them.
type manifestFile struct {
	Schema  int            `json:"schema"`
	Version string         `json:"version"`
	Files   []manifestItem `json:"files"`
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

// seal sets the version from the files written so far.
func (m *manifestFile) seal() {
	h := sha256.New()
	for _, f := range m.Files {
		fmt.Fprintf(h, "%s %s\n", f.Path, f.SHA256)
	}
	m.Version = hex.EncodeToString(h.Sum(nil))[:16]
}
