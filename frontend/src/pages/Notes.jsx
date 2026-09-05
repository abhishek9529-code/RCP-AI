import { useEffect, useState } from "react";

function Notes() {
  const [notes, setNotes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [search, setSearch] = useState("");

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [notesLoaded, setNotesLoaded] = useState(false);

  const currentWorkspace =
    localStorage.getItem("lifeos_current_workspace") ||
    "My Workspace";

  // =====================================================
  // LOAD NOTES
  // =====================================================

  useEffect(() => {
    const savedNotes =
      localStorage.getItem("lifeos_notes");

    if (savedNotes) {
      try {
        const parsedNotes = JSON.parse(savedNotes);

        if (Array.isArray(parsedNotes)) {
          setNotes(parsedNotes);
        }
      } catch (error) {
        console.error(
          "Failed to load notes:",
          error
        );
      }
    }

    setNotesLoaded(true);
  }, []);

  // =====================================================
  // SAVE NOTES
  // =====================================================

  useEffect(() => {
    if (!notesLoaded) return;

    localStorage.setItem(
      "lifeos_notes",
      JSON.stringify(notes)
    );
  }, [notes, notesLoaded]);

  // =====================================================
  // OPEN CREATE MODAL
  // =====================================================

  const openCreateNote = () => {
    setEditingNote(null);
    setTitle("");
    setContent("");
    setShowModal(true);
  };

  // =====================================================
  // OPEN EDIT MODAL
  // =====================================================

  const openEditNote = (note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setShowModal(true);
  };

  // =====================================================
  // SAVE NOTE
  // =====================================================

  const handleSaveNote = () => {
    if (!title.trim()) {
      alert("Please enter note title.");
      return;
    }

    if (!content.trim()) {
      alert("Please enter note content.");
      return;
    }

    // EDIT
    if (editingNote) {
      setNotes((previousNotes) =>
        previousNotes.map((note) =>
          note.id === editingNote.id
            ? {
                ...note,
                title: title.trim(),
                content: content.trim(),
                updatedAt:
                  new Date().toISOString(),
              }
            : note
        )
      );
    }

    // CREATE
    else {
      const newNote = {
        id: Date.now(),
        title: title.trim(),
        content: content.trim(),
        workspace: currentWorkspace,
        createdAt:
          new Date().toISOString(),
        updatedAt:
          new Date().toISOString(),
      };

      setNotes((previousNotes) => [
        ...previousNotes,
        newNote,
      ]);
    }

    setTitle("");
    setContent("");
    setEditingNote(null);
    setShowModal(false);

    window.dispatchEvent(
      new Event("lifeos_notes_updated")
    );
  };

  // =====================================================
  // DELETE NOTE
  // =====================================================

  const handleDeleteNote = (noteId) => {
    if (!window.confirm("Delete this note?")) {
      return;
    }

    setNotes((previousNotes) =>
      previousNotes.filter(
        (note) => note.id !== noteId
      )
    );

    window.dispatchEvent(
      new Event("lifeos_notes_updated")
    );
  };

  // =====================================================
  // WORKSPACE NOTES
  // =====================================================

  const workspaceNotes = notes.filter(
    (note) =>
      (note.workspace || "My Workspace") ===
      currentWorkspace
  );

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredNotes = workspaceNotes.filter(
    (note) => {
      const searchText =
        search.toLowerCase().trim();

      if (!searchText) {
        return true;
      }

      return (
        note.title
          .toLowerCase()
          .includes(searchText) ||
        note.content
          .toLowerCase()
          .includes(searchText)
      );
    }
  );

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (dateString) => {
    if (!dateString) return "";

    return new Date(dateString).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="tasks-page">

      {/* HEADER */}

      <div className="tasks-header">

        <div>
          <h1>Notes</h1>

          <p>
            Capture ideas, information and
            important workspace notes.
          </p>
        </div>

        <button
          className="add-task-button"
          onClick={openCreateNote}
        >
          + Create Note
        </button>

      </div>

      {/* SUMMARY */}

      <div className="task-summary">

        <div className="summary-card">

          <span className="summary-icon">
            📝
          </span>

          <div>
            <p>Total Notes</p>
            <h2>{workspaceNotes.length}</h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            🔍
          </span>

          <div>
            <p>Search Results</p>
            <h2>{filteredNotes.length}</h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            💡
          </span>

          <div>
            <p>Ideas</p>
            <h2>
              {workspaceNotes.filter(
                (note) =>
                  note.title
                    .toLowerCase()
                    .includes("idea")
              ).length}
            </h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            📚
          </span>

          <div>
            <p>Workspace</p>
            <h2>
              {currentWorkspace}
            </h2>
          </div>

        </div>

      </div>

      {/* SEARCH */}

      <div
        style={{
          marginBottom: "20px",
        }}
      >

        <input
          type="text"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="🔍 Search notes..."
          style={{
            width: "100%",
            padding: "14px 16px",
            borderRadius: "10px",
            border: "1px solid #30343d",
            background: "#181a20",
            color: "#ffffff",
            outline: "none",
            fontSize: "14px",
          }}
        />

      </div>

      {/* NOTES */}

      <div className="task-container">

        {filteredNotes.length === 0 ? (

          <div className="empty-task-state">

            <div className="empty-task-icon">
              📝
            </div>

            <h2>
              {search
                ? "No notes found"
                : "No notes yet"}
            </h2>

            <p>
              {search
                ? "Try another search term."
                : "Create your first note and keep important information organized."}
            </p>

            {!search && (
              <button
                className="add-task-button"
                onClick={openCreateNote}
              >
                + Create Your First Note
              </button>
            )}

          </div>

        ) : (

          <div className="task-list">

            {filteredNotes.map((note) => (

              <div
                className="task-item"
                key={note.id}
              >

                <div className="task-main-content">

                  <div className="task-content">

                    <h3>
                      📝 {note.title}
                    </h3>

                    <p>
                      {note.content}
                    </p>

                    <div className="task-meta">

                      <span className="status">
                        Created{" "}
                        {formatDate(
                          note.createdAt
                        )}
                      </span>

                      {note.updatedAt !==
                        note.createdAt && (
                        <span className="due-date">
                          Edited{" "}
                          {formatDate(
                            note.updatedAt
                          )}
                        </span>
                      )}

                    </div>

                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      marginTop: "14px",
                    }}
                  >

                    <button
                      className="complete-button"
                      onClick={() =>
                        openEditNote(note)
                      }
                    >
                      ✏️ Edit
                    </button>

                    <button
                      className="delete-button"
                      onClick={() =>
                        handleDeleteNote(
                          note.id
                        )
                      }
                    >
                      🗑 Delete
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

      {/* CREATE / EDIT MODAL */}

      {showModal && (

        <div
          className="modal-overlay"
          onClick={() =>
            setShowModal(false)
          }
        >

          <div
            className="task-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="modal-header">

              <div>

                <h2>
                  {editingNote
                    ? "Edit Note"
                    : "Create Note"}
                </h2>

                <p>
                  {editingNote
                    ? "Update your note."
                    : "Save an important idea or information."}
                </p>

              </div>

              <button
                className="modal-close"
                onClick={() =>
                  setShowModal(false)
                }
              >
                ✕
              </button>

            </div>

            <div className="task-form">

              <div className="form-group">

                <label>
                  Note Title
                </label>

                <input
                  type="text"
                  value={title}
                  onChange={(event) =>
                    setTitle(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Project Ideas"
                />

              </div>

              <div className="form-group">

                <label>
                  Note Content
                </label>

                <textarea
                  value={content}
                  onChange={(event) =>
                    setContent(
                      event.target.value
                    )
                  }
                  placeholder="Write your note here..."
                  rows="8"
                />

              </div>

              <div className="modal-actions">

                <button
                  className="cancel-button"
                  onClick={() =>
                    setShowModal(false)
                  }
                >
                  Cancel
                </button>

                <button
                  className="create-button"
                  onClick={handleSaveNote}
                >
                  {editingNote
                    ? "Save Changes"
                    : "Create Note"}
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Notes;