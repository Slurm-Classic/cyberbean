import { useRef } from "react";
import type { Character } from "../types";

interface Props {
  characters: Character[];
  currentId: string;
  onNew: () => void;
  onLoad: (character: Character) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onExportAll: () => void;
  onImport: (file: File) => void;
}

export function CharacterMenu({
  characters,
  currentId,
  onNew,
  onLoad,
  onDelete,
  onExport,
  onExportAll,
  onImport,
}: Props) {
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <details className="menu">
      <summary>Characters</summary>
      <div className="menu-body">
        <button type="button" className="primary" onClick={onNew}>
          + New character
        </button>

        <div className="menu-list">
          {characters.length === 0 && <p className="muted small">No saved characters yet.</p>}
          {characters.map((character) => (
            <div
              key={character.id}
              className={`menu-row ${character.id === currentId ? "current" : ""}`}
            >
              <button type="button" className="ghost" onClick={() => onLoad(character)}>
                {character.name || "Unnamed"}
                <span className="muted small"> · {character.handle || "no handle"}</span>
              </button>
              <button
                type="button"
                className="ghost danger"
                title="Delete"
                aria-label={`Delete ${character.name || "Unnamed"}`}
                onClick={() => {
                  if (window.confirm(`Delete ${character.name || "this character"}?`)) {
                    onDelete(character.id);
                  }
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="menu-actions">
          <button type="button" className="ghost" onClick={onExport}>
            Export JSON
          </button>
          <button type="button" className="ghost" onClick={onExportAll}>
            Export all
          </button>
          <button type="button" className="ghost" onClick={() => fileInput.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImport(file);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </details>
  );
}
