import { useEffect, useState } from "react";

function Goals() {
  const [showModal, setShowModal] = useState(false);
  const [goals, setGoals] = useState([]);

  const [goalTitle, setGoalTitle] = useState("");
  const [goalDescription, setGoalDescription] = useState("");
  const [goalTargetDate, setGoalTargetDate] = useState("");

  const [goalsLoaded, setGoalsLoaded] = useState(false);

  const currentWorkspace =
    localStorage.getItem("lifeos_current_workspace") ||
    "My Workspace";

  // =====================================================
  // LOAD GOALS
  // =====================================================

  useEffect(() => {
    const savedGoals = localStorage.getItem("lifeos_goals");

    if (savedGoals) {
      try {
        const parsedGoals = JSON.parse(savedGoals);

        if (Array.isArray(parsedGoals)) {
          setGoals(parsedGoals);
        }
      } catch (error) {
        console.error("Failed to load goals:", error);
      }
    }

    setGoalsLoaded(true);
  }, []);

  // =====================================================
  // SAVE GOALS
  // =====================================================

  useEffect(() => {
    if (!goalsLoaded) return;

    localStorage.setItem(
      "lifeos_goals",
      JSON.stringify(goals)
    );
  }, [goals, goalsLoaded]);

  // =====================================================
  // CREATE GOAL
  // =====================================================

  const handleCreateGoal = () => {
    const trimmedTitle = goalTitle.trim();

    if (!trimmedTitle) {
      alert("Please enter a goal title.");
      return;
    }

    const newGoal = {
      id: Date.now(),
      title: trimmedTitle,
      description: goalDescription.trim(),
      targetDate: goalTargetDate,
      progress: 0,
      status: "In Progress",
      workspace: currentWorkspace,
      createdAt: new Date().toISOString(),
    };

    setGoals((previousGoals) => [
      ...previousGoals,
      newGoal,
    ]);

    setGoalTitle("");
    setGoalDescription("");
    setGoalTargetDate("");

    setShowModal(false);

    window.dispatchEvent(
      new Event("lifeos_goals_updated")
    );
  };

  // =====================================================
  // DELETE GOAL
  // =====================================================

  const handleDeleteGoal = (goalId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this goal?"
    );

    if (!confirmed) return;

    setGoals((previousGoals) =>
      previousGoals.filter(
        (goal) => goal.id !== goalId
      )
    );

    window.dispatchEvent(
      new Event("lifeos_goals_updated")
    );
  };

  // =====================================================
  // UPDATE PROGRESS
  // =====================================================

  const handleProgressChange = (goalId, progress) => {
    const newProgress = Number(progress);

    setGoals((previousGoals) =>
      previousGoals.map((goal) => {
        if (goal.id !== goalId) {
          return goal;
        }

        const completed =
          newProgress >= 100;

        return {
          ...goal,
          progress: newProgress,
          status: completed
            ? "Completed"
            : "In Progress",
        };
      })
    );

    window.dispatchEvent(
      new Event("lifeos_goals_updated")
    );
  };

  // =====================================================
  // COMPLETE GOAL
  // =====================================================

  const handleCompleteGoal = (goalId) => {
    setGoals((previousGoals) =>
      previousGoals.map((goal) => {
        if (goal.id !== goalId) {
          return goal;
        }

        return {
          ...goal,
          progress: 100,
          status: "Completed",
        };
      })
    );

    window.dispatchEvent(
      new Event("lifeos_goals_updated")
    );
  };

  // =====================================================
  // CURRENT WORKSPACE GOALS
  // =====================================================

  const workspaceGoals = goals.filter((goal) => {
    const goalWorkspace =
      goal.workspace || "My Workspace";

    return goalWorkspace === currentWorkspace;
  });

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalGoals = workspaceGoals.length;

  const completedGoals = workspaceGoals.filter(
    (goal) => goal.status === "Completed"
  ).length;

  const inProgressGoals = workspaceGoals.filter(
    (goal) => goal.status !== "Completed"
  ).length;

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const overdueGoals = workspaceGoals.filter(
    (goal) => {
      if (goal.status === "Completed") {
        return false;
      }

      if (!goal.targetDate) {
        return false;
      }

      const targetDate = new Date(
        goal.targetDate
      );

      targetDate.setHours(0, 0, 0, 0);

      return targetDate < today;
    }
  ).length;

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="tasks-page">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="tasks-header">

        <div>
          <h1>Goals</h1>

          <p>
            Set goals, track your progress and achieve
            what matters to you.
          </p>
        </div>

        <button
          className="add-task-button"
          onClick={() => setShowModal(true)}
        >
          + Create Goal
        </button>

      </div>

      {/* =================================================
          SUMMARY
      ================================================= */}

      <div className="task-summary">

        <div className="summary-card">

          <span className="summary-icon">
            🎯
          </span>

          <div>
            <p>Total Goals</p>
            <h2>{totalGoals}</h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            ⏳
          </span>

          <div>
            <p>In Progress</p>
            <h2>{inProgressGoals}</h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            ✅
          </span>

          <div>
            <p>Completed</p>
            <h2>{completedGoals}</h2>
          </div>

        </div>

        <div className="summary-card">

          <span className="summary-icon">
            ⚠️
          </span>

          <div>
            <p>Overdue</p>
            <h2>{overdueGoals}</h2>
          </div>

        </div>

      </div>

      {/* =================================================
          GOAL LIST
      ================================================= */}

      <div className="task-container">

        {workspaceGoals.length === 0 ? (

          <div className="empty-task-state">

            <div className="empty-task-icon">
              🎯
            </div>

            <h2>No goals yet</h2>

            <p>
              Create your first goal and start
              tracking your progress.
            </p>

            <button
              className="add-task-button"
              onClick={() => setShowModal(true)}
            >
              + Create Your First Goal
            </button>

          </div>

        ) : (

          <div className="task-list">

            {workspaceGoals.map((goal) => (

              <div
                className="task-item"
                key={goal.id}
              >

                <div className="task-main-content">

                  {/* GOAL CONTENT */}

                  <div className="task-content">

                    <h3>
                      {goal.title}
                    </h3>

                    {goal.description && (
                      <p>
                        {goal.description}
                      </p>
                    )}

                    <div className="task-meta">

                      <span
                        className="status"
                      >
                        {goal.status}
                      </span>

                      {goal.targetDate && (
                        <span className="due-date">
                          📅 {goal.targetDate}
                        </span>
                      )}

                    </div>

                  </div>

                  {/* PROGRESS */}

                  <div className="goal-progress">

                    <div className="goal-progress-header">

                      <span>
                        Progress
                      </span>

                      <strong>
                        {goal.progress}%
                      </strong>

                    </div>

                    <div className="goal-progress-bar">

                      <div
                        className="goal-progress-fill"
                        style={{
                          width:
                            `${goal.progress}%`,
                        }}
                      />

                    </div>

                    {/* PROGRESS CONTROL */}

                    {goal.status !== "Completed" && (
                      <div
                        style={{
                          marginTop: "12px",
                        }}
                      >

                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={goal.progress}
                          onChange={(event) =>
                            handleProgressChange(
                              goal.id,
                              event.target.value
                            )
                          }
                          style={{
                            width: "100%",
                            cursor: "pointer",
                          }}
                        />

                      </div>
                    )}

                  </div>

                  {/* ACTIONS */}

                  <div
                    className="task-actions"
                    style={{
                      marginTop: "14px",
                      display: "flex",
                      gap: "10px",
                    }}
                  >

                    {goal.status !== "Completed" && (
                      <button
                        className="complete-button"
                        onClick={() =>
                          handleCompleteGoal(
                            goal.id
                          )
                        }
                      >
                        ✓ Complete
                      </button>
                    )}

                    <button
                      className="delete-button"
                      onClick={() =>
                        handleDeleteGoal(
                          goal.id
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

      {/* =================================================
          CREATE GOAL MODAL
      ================================================= */}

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

            {/* MODAL HEADER */}

            <div className="modal-header">

              <div>

                <h2>
                  Create Goal
                </h2>

                <p>
                  Define a goal you want
                  to achieve.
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

            {/* FORM */}

            <div className="task-form">

              {/* TITLE */}

              <div className="form-group">

                <label>
                  Goal Title
                </label>

                <input
                  type="text"
                  value={goalTitle}
                  onChange={(event) =>
                    setGoalTitle(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Complete LifeOS AI project"
                />

              </div>

              {/* DESCRIPTION */}

              <div className="form-group">

                <label>
                  Description
                </label>

                <textarea
                  value={goalDescription}
                  onChange={(event) =>
                    setGoalDescription(
                      event.target.value
                    )
                  }
                  placeholder="Describe your goal..."
                  rows="4"
                />

              </div>

              {/* DATE */}

              <div className="form-group">

                <label>
                  Target Date
                </label>

                <input
                  type="date"
                  value={goalTargetDate}
                  onChange={(event) =>
                    setGoalTargetDate(
                      event.target.value
                    )
                  }
                />

              </div>

              {/* ACTIONS */}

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
                  onClick={
                    handleCreateGoal
                  }
                >
                  Create Goal
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Goals;