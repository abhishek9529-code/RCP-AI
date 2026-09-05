import { useEffect, useState } from "react";

function Files() {
  const [files, setFiles] = useState([]);
  const [filesLoaded, setFilesLoaded] = useState(false);

  const currentWorkspace =
    localStorage.getItem("lifeos_current_workspace") ||
    "My Workspace";

  useEffect(() => {
    const savedFiles =
      localStorage.getItem("lifeos_files");

    if (savedFiles) {
      try {
        const parsed = JSON.parse(savedFiles);

        if (Array.isArray(parsed)) {
          setFiles(parsed);
        }
      } catch (error) {
        console.error("Failed to load files:", error);
      }
    }

    setFilesLoaded(true);
  }, []);

  useEffect(() => {
    if (!filesLoaded) return;

    localStorage.setItem(
      "lifeos_files",
      JSON.stringify(files)
    );
  }, [files, filesLoaded]);

  const handleFileUpload = (event) => {
    const selectedFiles = Array.from(
      event.target.files
    );

    if (selectedFiles.length === 0) return;

    const newFiles = selectedFiles.map((file) => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type || "Unknown",
      workspace: currentWorkspace,
      uploadedAt: new Date().toISOString(),
    }));

    setFiles((previousFiles) => [
      ...previousFiles,
      ...newFiles,
    ]);

    window.dispatchEvent(
      new Event("lifeos_files_updated")
    );

    event.target.value = "";
  };

  const handleDeleteFile = (fileId) => {
    if (!window.confirm("Delete this file?")) {
      return;
    }

    setFiles((previousFiles) =>
      previousFiles.filter(
        (file) => file.id !== fileId
      )
    );

    window.dispatchEvent(
      new Event("lifeos_files_updated")
    );
  };

  const workspaceFiles = files.filter(
    (file) =>
      (file.workspace || "My Workspace") ===
      currentWorkspace
  );

  const formatSize = (bytes) => {
    if (!bytes) return "0 KB";

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(
      bytes /
      (1024 * 1024)
    ).toFixed(1)} MB`;
  };

  const getFileIcon = (type, name) => {
    const extension =
      name.split(".").pop().toLowerCase();

    if (type.includes("image")) return "🖼️";
    if (type.includes("pdf") || extension === "pdf")
      return "📕";
    if (
      type.includes("word") ||
      extension === "doc" ||
      extension === "docx"
    )
      return "📘";
    if (
      type.includes("sheet") ||
      extension === "xls" ||
      extension === "xlsx"
    )
      return "📗";
    if (
      type.includes("zip") ||
      extension === "zip"
    )
      return "🗜️";

    return "📄";
  };

  return (
    <div className="tasks-page">

      <div className="tasks-header">
        <div>
          <h1>Files</h1>

          <p>
            Store and manage files inside your
            workspace.
          </p>
        </div>

        <label className="add-task-button">
          + Upload File

          <input
            type="file"
            multiple
            onChange={handleFileUpload}
            style={{ display: "none" }}
          />
        </label>
      </div>

      <div className="task-summary">

        <div className="summary-card">
          <span className="summary-icon">📁</span>

          <div>
            <p>Total Files</p>
            <h2>{workspaceFiles.length}</h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">📄</span>

          <div>
            <p>Documents</p>
            <h2>
              {
                workspaceFiles.filter(
                  (file) =>
                    !file.type.includes("image")
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">🖼️</span>

          <div>
            <p>Images</p>
            <h2>
              {
                workspaceFiles.filter(
                  (file) =>
                    file.type.includes("image")
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">💾</span>

          <div>
            <p>Storage</p>
            <h2>
              {formatSize(
                workspaceFiles.reduce(
                  (total, file) =>
                    total + (file.size || 0),
                  0
                )
              )}
            </h2>
          </div>
        </div>

      </div>

      <div className="task-container">

        {workspaceFiles.length === 0 ? (

          <div className="empty-task-state">

            <div className="empty-task-icon">
              📁
            </div>

            <h2>No files yet</h2>

            <p>
              Upload documents, images and other
              files to this workspace.
            </p>

            <label className="add-task-button">
              + Upload Your First File

              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                style={{ display: "none" }}
              />
            </label>

          </div>

        ) : (

          <div className="task-list">

            {workspaceFiles.map((file) => (

              <div
                className="task-item"
                key={file.id}
              >

                <div className="task-main-content">

                  <div className="task-content">

                    <h3>
                      {getFileIcon(
                        file.type,
                        file.name
                      )}{" "}
                      {file.name}
                    </h3>

                    <div className="task-meta">

                      <span className="status">
                        {file.type ||
                          "Unknown file"}
                      </span>

                      <span className="due-date">
                        💾 {formatSize(file.size)}
                      </span>

                    </div>

                  </div>

                  <button
                    className="delete-button"
                    onClick={() =>
                      handleDeleteFile(file.id)
                    }
                  >
                    🗑 Delete
                  </button>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </div>
  );
}

export default Files;
