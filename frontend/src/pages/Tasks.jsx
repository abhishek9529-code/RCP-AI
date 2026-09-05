import { useEffect, useState } from "react";

function Tasks() {
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [taskDueDate, setTaskDueDate] = useState("");

  const [taskFilter, setTaskFilter] = useState("All Tasks");

  const [tasks, setTasks] = useState([]);

  /* =====================================================
     TASKS LOADED CHECK
  ===================================================== */

  const [tasksLoaded, setTasksLoaded] = useState(false);


  /* =====================================================
     LOAD TASKS FROM LOCAL STORAGE
  ===================================================== */

  useEffect(() => {
    const savedTasks =
      localStorage.getItem("lifeos_tasks");

    if (savedTasks) {
      try {
        const parsedTasks =
          JSON.parse(savedTasks);

        if (Array.isArray(parsedTasks)) {
          setTasks(parsedTasks);
        }
      } catch (error) {
        console.error(
          "Failed to load saved tasks:",
          error
        );
      }
    }

    /*
      Important:
      Loading complete झाल्यानंतरच
      save process सुरू होईल.
    */

    setTasksLoaded(true);

  }, []);


  /* =====================================================
     SAVE TASKS TO LOCAL STORAGE
  ===================================================== */

  useEffect(() => {

    if (!tasksLoaded) {
      return;
    }

    localStorage.setItem(
      "lifeos_tasks",
      JSON.stringify(tasks)
    );

  }, [tasks, tasksLoaded]);


  /* =====================================================
     OPEN CREATE TASK
  ===================================================== */

  const openCreateTask = () => {
    setCreateTaskOpen(true);
  };


  /* =====================================================
     CLOSE CREATE TASK
  ===================================================== */

  const closeCreateTask = () => {

    setCreateTaskOpen(false);

    setTaskTitle("");
    setTaskDescription("");
    setTaskPriority("Medium");
    setTaskDueDate("");

  };


  /* =====================================================
     CREATE TASK
  ===================================================== */

  const handleCreateTask = (event) => {

    event.preventDefault();

    if (!taskTitle.trim()) {
      return;
    }

    const currentWorkspace =
      localStorage.getItem(
        "lifeos_current_workspace"
      ) || "My Workspace";


    const newTask = {

      id: Date.now(),

      title:
        taskTitle.trim(),

      description:
        taskDescription.trim(),

      priority:
        taskPriority,

      dueDate:
        taskDueDate,

      status:
        "Pending",

      workspace:
        currentWorkspace,

      createdAt:
        new Date().toISOString(),

    };


    setTasks(
      (previousTasks) => [
        ...previousTasks,
        newTask,
      ]
    );


    closeCreateTask();


    /* Notify Dashboard */

    window.dispatchEvent(
      new Event("lifeos_tasks_updated")
    );

  };


  /* =====================================================
     COMPLETE / UNCOMPLETE TASK
  ===================================================== */

  const handleCompleteTask = (taskId) => {

    setTasks(
      (previousTasks) =>
        previousTasks.map(
          (task) =>
            task.id === taskId
              ? {
                  ...task,

                  status:
                    task.status === "Completed"
                      ? "Pending"
                      : "Completed",
                }
              : task
        )
    );


    window.dispatchEvent(
      new Event("lifeos_tasks_updated")
    );

  };


  /* =====================================================
     DELETE TASK
  ===================================================== */

  const handleDeleteTask = (taskId) => {

    setTasks(
      (previousTasks) =>
        previousTasks.filter(
          (task) =>
            task.id !== taskId
        )
    );


    window.dispatchEvent(
      new Event("lifeos_tasks_updated")
    );

  };


  /* =====================================================
     CURRENT WORKSPACE
  ===================================================== */

  const currentWorkspace =
    localStorage.getItem(
      "lifeos_current_workspace"
    ) || "My Workspace";


  /* =====================================================
     WORKSPACE TASKS
  ===================================================== */

  const workspaceTasks =
    tasks.filter((task) => {

      const taskWorkspace =
        task.workspace ||
        "My Workspace";

      return (
        taskWorkspace ===
        currentWorkspace
      );

    });


  /* =====================================================
     TASK COUNTS
  ===================================================== */

  const totalTasks =
    workspaceTasks.length;


  const pendingTasks =
    workspaceTasks.filter(
      (task) =>
        task.status === "Pending"
    ).length;


  const completedTasks =
    workspaceTasks.filter(
      (task) =>
        task.status === "Completed"
    ).length;


  const overdueTasks =
    workspaceTasks.filter(
      (task) => {

        if (
          !task.dueDate ||
          task.status === "Completed"
        ) {
          return false;
        }


        const today =
          new Date();

        today.setHours(
          0,
          0,
          0,
          0
        );


        const dueDate =
          new Date(
            task.dueDate
          );

        dueDate.setHours(
          0,
          0,
          0,
          0
        );


        return (
          dueDate < today
        );

      }
    ).length;


  /* =====================================================
     FILTER TASKS
  ===================================================== */

  const filteredTasks =
    workspaceTasks.filter(
      (task) => {

        if (
          taskFilter ===
          "All Tasks"
        ) {
          return true;
        }


        if (
          taskFilter ===
          "Pending"
        ) {
          return (
            task.status ===
            "Pending"
          );
        }


        if (
          taskFilter ===
          "Completed"
        ) {
          return (
            task.status ===
            "Completed"
          );
        }


        if (
          taskFilter ===
          "Overdue"
        ) {

          if (
            !task.dueDate ||
            task.status ===
              "Completed"
          ) {
            return false;
          }


          const today =
            new Date();

          today.setHours(
            0,
            0,
            0,
            0
          );


          const dueDate =
            new Date(
              task.dueDate
            );

          dueDate.setHours(
            0,
            0,
            0,
            0
          );


          return (
            dueDate < today
          );

        }


        return true;

      }
    );


  return (
    <div className="module-page">

      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <div className="module-page-header">

        <div>

          <p className="module-label">
            TASKS
          </p>

          <h1>
            Tasks
          </h1>

          <p>
            Manage your tasks, deadlines and priorities
            in one place.
          </p>

        </div>


        <button
          className="primary-action-button"
          onClick={openCreateTask}
        >
          + New Task
        </button>

      </div>


      {/* =================================================
          TASK SUMMARY
      ================================================= */}

      <div className="task-summary">

        <div className="task-summary-card">

          <span className="task-summary-icon">
            📋
          </span>

          <div>

            <p>
              Total Tasks
            </p>

            <h2>
              {totalTasks}
            </h2>

          </div>

        </div>


        <div className="task-summary-card">

          <span className="task-summary-icon">
            ⏳
          </span>

          <div>

            <p>
              Pending
            </p>

            <h2>
              {pendingTasks}
            </h2>

          </div>

        </div>


        <div className="task-summary-card">

          <span className="task-summary-icon">
            ✅
          </span>

          <div>

            <p>
              Completed
            </p>

            <h2>
              {completedTasks}
            </h2>

          </div>

        </div>


        <div className="task-summary-card">

          <span className="task-summary-icon">
            ⚠️
          </span>

          <div>

            <p>
              Overdue
            </p>

            <h2>
              {overdueTasks}
            </h2>

          </div>

        </div>

      </div>


      {/* =================================================
          TASK CONTAINER
      ================================================= */}

      <div className="tasks-container">

        <div className="tasks-header">

          <div>

            <h2>
              Your Tasks
            </h2>

            <p>
              Keep track of everything that needs to be done.
            </p>

          </div>


          <select
            className="task-filter"
            value={taskFilter}
            onChange={(event) =>
              setTaskFilter(
                event.target.value
              )
            }
          >

            <option>
              All Tasks
            </option>

            <option>
              Pending
            </option>

            <option>
              Completed
            </option>

            <option>
              Overdue
            </option>

          </select>

        </div>


        {/* =================================================
            TASK LIST
        ================================================= */}

        {filteredTasks.length > 0 ? (

          <div className="task-list">

            {filteredTasks.map(
              (task) => {

                const isCompleted =
                  task.status ===
                  "Completed";


                return (

                  <div
                    className={
                      isCompleted
                        ? "task-item task-completed"
                        : "task-item"
                    }
                    key={task.id}
                  >

                    <div className="task-item-main">

                      <button
                        className={
                          isCompleted
                            ? "task-checkbox completed"
                            : "task-checkbox"
                        }
                        onClick={() =>
                          handleCompleteTask(
                            task.id
                          )
                        }
                        title={
                          isCompleted
                            ? "Mark as pending"
                            : "Mark as completed"
                        }
                      >
                        {isCompleted
                          ? "✓"
                          : "☐"}
                      </button>


                      <div className="task-content">

                        <h3>
                          {task.title}
                        </h3>


                        {task.description && (

                          <p>
                            {task.description}
                          </p>

                        )}

                      </div>

                    </div>


                    <div className="task-item-meta">

                      <span
                        className={`task-priority priority-${task.priority.toLowerCase()}`}
                      >
                        {task.priority}
                      </span>


                      {task.dueDate && (

                        <span className="task-due-date">
                          📅 {task.dueDate}
                        </span>

                      )}


                      <span className="task-status">
                        {task.status}
                      </span>


                      <button
                        className="task-delete-button"
                        onClick={() =>
                          handleDeleteTask(
                            task.id
                          )
                        }
                        title="Delete task"
                      >
                        🗑️
                      </button>

                    </div>

                  </div>

                );

              }
            )}

          </div>

        ) : (

          <div className="empty-tasks">

            <div className="empty-task-icon">

              {taskFilter ===
              "All Tasks"
                ? "✅"
                : "🔍"}

            </div>


            <h3>

              {taskFilter ===
              "All Tasks"
                ? "No tasks yet"
                : `No ${taskFilter.toLowerCase()} tasks`}

            </h3>


            <p>

              {taskFilter ===
              "All Tasks"
                ? "Create your first task and start organizing your work."
                : "There are no tasks matching this filter."}

            </p>


            {taskFilter ===
              "All Tasks" && (

              <button
                className="primary-action-button"
                onClick={
                  openCreateTask
                }
              >
                + Create Your First Task
              </button>

            )}

          </div>

        )}

      </div>


      {/* =================================================
          CREATE TASK MODAL
      ================================================= */}

      {createTaskOpen && (

        <div
          className="task-modal-overlay"
          onClick={closeCreateTask}
        >

          <div
            className="task-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="task-modal-header">

              <div>

                <h2>
                  Create New Task
                </h2>

                <p>
                  Add a task with priority and deadline.
                </p>

              </div>


              <button
                className="task-modal-close"
                onClick={
                  closeCreateTask
                }
              >
                ×
              </button>

            </div>


            <form
              onSubmit={
                handleCreateTask
              }
            >

              <div className="form-group">

                <label>
                  Task Title
                </label>

                <input
                  type="text"
                  placeholder="e.g. Complete project report"
                  value={taskTitle}
                  onChange={(event) =>
                    setTaskTitle(
                      event.target.value
                    )
                  }
                  required
                  autoFocus
                />

              </div>


              <div className="form-group">

                <label>
                  Description
                </label>

                <textarea
                  placeholder="Describe what needs to be done..."
                  value={
                    taskDescription
                  }
                  onChange={(event) =>
                    setTaskDescription(
                      event.target.value
                    )
                  }
                  rows="4"
                />

              </div>


              <div className="form-group">

                <label>
                  Priority
                </label>

                <select
                  value={
                    taskPriority
                  }
                  onChange={(event) =>
                    setTaskPriority(
                      event.target.value
                    )
                  }
                >

                  <option value="Low">
                    Low
                  </option>

                  <option value="Medium">
                    Medium
                  </option>

                  <option value="High">
                    High
                  </option>

                </select>

              </div>


              <div className="form-group">

                <label>
                  Due Date
                </label>

                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(event) =>
                    setTaskDueDate(
                      event.target.value
                    )
                  }
                />

              </div>


              <div className="task-modal-actions">

                <button
                  type="button"
                  className="modal-cancel-button"
                  onClick={
                    closeCreateTask
                  }
                >
                  Cancel
                </button>


                <button
                  type="submit"
                  className="modal-create-button"
                >
                  Create Task
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Tasks;