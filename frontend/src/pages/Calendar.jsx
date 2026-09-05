import { useEffect, useState } from "react";

function Calendar() {
  const [events, setEvents] = useState([]);
  const [showModal, setShowModal] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [participants, setParticipants] = useState("");

  const [eventsLoaded, setEventsLoaded] = useState(false);

  const currentWorkspace =
    localStorage.getItem("lifeos_current_workspace") ||
    "My Workspace";

  // =====================================================
  // LOAD EVENTS
  // =====================================================

  useEffect(() => {
    const savedEvents =
      localStorage.getItem("lifeos_events");

    if (savedEvents) {
      try {
        const parsed = JSON.parse(savedEvents);

        if (Array.isArray(parsed)) {
          setEvents(parsed);
        }
      } catch (error) {
        console.error("Failed to load events:", error);
      }
    }

    setEventsLoaded(true);
  }, []);

  // =====================================================
  // SAVE EVENTS
  // =====================================================

  useEffect(() => {
    if (!eventsLoaded) return;

    localStorage.setItem(
      "lifeos_events",
      JSON.stringify(events)
    );
  }, [events, eventsLoaded]);

  // =====================================================
  // EVENT UPDATE BROADCAST
  // =====================================================

  const broadcastEventsUpdate = () => {
    window.dispatchEvent(
      new Event("lifeos_events_updated")
    );
  };

  // =====================================================
  // CREATE EVENT
  // =====================================================

  const handleCreateEvent = () => {
    if (!title.trim()) {
      alert("Please enter event title.");
      return;
    }

    if (!date) {
      alert("Please select a date.");
      return;
    }

    const participantList = participants
      .split(",")
      .map((person) => person.trim())
      .filter(Boolean);

    const newEvent = {
      id: `event_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 8)}`,

      title: title.trim(),
      description: description.trim(),

      date,
      time,
      endTime,

      location: location.trim(),

      participants: participantList,

      workspace: currentWorkspace,

      source: "Manual",

      createdAt: new Date().toISOString(),
    };

    setEvents((previous) => [
      ...previous,
      newEvent,
    ]);

    resetForm();

    setShowModal(false);

    broadcastEventsUpdate();
  };

  // =====================================================
  // RESET FORM
  // =====================================================

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDate("");
    setTime("");
    setEndTime("");
    setLocation("");
    setParticipants("");
  };

  // =====================================================
  // DELETE EVENT
  // =====================================================

  const handleDeleteEvent = (eventId) => {
    if (!window.confirm("Delete this event?")) {
      return;
    }

    setEvents((previous) =>
      previous.filter(
        (event) => event.id !== eventId
      )
    );

    broadcastEventsUpdate();
  };

  // =====================================================
  // AI EVENT CREATION
  // =====================================================

  const createAIEvent = (aiEvent) => {
    if (!aiEvent || !aiEvent.title) {
      return;
    }

    const participantList = Array.isArray(
      aiEvent.participants
    )
      ? aiEvent.participants
          .map((person) => String(person).trim())
          .filter(Boolean)
      : [];

    const eventDate = aiEvent.date || "";

    // Prevent duplicate AI events
    const alreadyExists = events.some(
      (event) =>
        event.source === "AI" &&
        event.title === aiEvent.title &&
        event.date === eventDate &&
        event.time === (aiEvent.time || "")
    );

    if (alreadyExists) {
      console.log(
        "⚠️ AI event already exists."
      );
      return;
    }

    const newAIEvent = {
      id: `ai_event_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 8)}`,

      title: String(aiEvent.title).trim(),

      description:
        aiEvent.description
          ? String(aiEvent.description).trim()
          : "",

      date: eventDate,

      time:
        aiEvent.time
          ? String(aiEvent.time)
          : "",

      endTime:
        aiEvent.endTime
          ? String(aiEvent.endTime)
          : "",

      location:
        aiEvent.location
          ? String(aiEvent.location).trim()
          : "",

      participants: participantList,

      workspace: currentWorkspace,

      source: "AI",

      createdAt: new Date().toISOString(),

      aiGenerated: true,
    };

    setEvents((previous) => [
      ...previous,
      newAIEvent,
    ]);

    broadcastEventsUpdate();

    console.log(
      "🤖 AI Event created:",
      newAIEvent
    );

    return newAIEvent;
  };

  // =====================================================
  // LISTEN FOR AI EVENTS
  // =====================================================

  useEffect(() => {
    const handleAIEvent = (event) => {
      const aiEvent = event.detail;

      if (!aiEvent) {
        return;
      }

      createAIEvent(aiEvent);
    };

    window.addEventListener(
      "lifeos_ai_event_created",
      handleAIEvent
    );

    return () => {
      window.removeEventListener(
        "lifeos_ai_event_created",
        handleAIEvent
      );
    };
  }, [events, currentWorkspace]);

  // =====================================================
  // PENDING AI EVENTS
  // =====================================================

  useEffect(() => {
    if (!eventsLoaded) return;

    const pendingEvents =
      localStorage.getItem(
        "lifeos_pending_ai_events"
      );

    if (!pendingEvents) {
      return;
    }

    try {
      const parsed = JSON.parse(
        pendingEvents
      );

      if (Array.isArray(parsed)) {
        parsed.forEach((aiEvent) => {
          createAIEvent(aiEvent);
        });

        localStorage.removeItem(
          "lifeos_pending_ai_events"
        );
      }
    } catch (error) {
      console.error(
        "Failed to load pending AI events:",
        error
      );
    }
  }, [eventsLoaded]);

  // =====================================================
  // WORKSPACE EVENTS
  // =====================================================

  const workspaceEvents = events
    .filter(
      (event) =>
        (event.workspace || "My Workspace") ===
        currentWorkspace
    )
    .sort((a, b) => {
      const first = new Date(
        `${a.date}T${a.time || "00:00"}`
      );

      const second = new Date(
        `${b.date}T${b.time || "00:00"}`
      );

      return first - second;
    });

  // =====================================================
  // DATE GROUPS
  // =====================================================

  const todayString =
    new Date().toISOString().split("T")[0];

  const todayEvents =
    workspaceEvents.filter(
      (event) =>
        event.date === todayString
    );

  const upcomingEvents =
    workspaceEvents.filter(
      (event) =>
        event.date > todayString
    );

  const pastEvents =
    workspaceEvents.filter(
      (event) =>
        event.date < todayString
    );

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
          <h1>Calendar</h1>

          <p>
            Plan events, meetings and important
            activities in your workspace.
          </p>
        </div>

        <button
          className="add-task-button"
          onClick={() => setShowModal(true)}
        >
          + Create Event
        </button>

      </div>

      {/* =================================================
          SUMMARY
      ================================================= */}

      <div className="task-summary">

        <div className="summary-card">
          <span className="summary-icon">
            📅
          </span>

          <div>
            <p>Total Events</p>
            <h2>
              {workspaceEvents.length}
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">
            🔥
          </span>

          <div>
            <p>Today</p>
            <h2>
              {todayEvents.length}
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">
            🚀
          </span>

          <div>
            <p>Upcoming</p>
            <h2>
              {upcomingEvents.length}
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">
            ✓
          </span>

          <div>
            <p>Past</p>
            <h2>
              {pastEvents.length}
            </h2>
          </div>
        </div>

      </div>

      {/* =================================================
          EVENTS
      ================================================= */}

      <div className="task-container">

        {workspaceEvents.length === 0 ? (

          <div className="empty-task-state">

            <div className="empty-task-icon">
              📅
            </div>

            <h2>No events yet</h2>

            <p>
              Create your first event and start
              planning your schedule.
            </p>

            <button
              className="add-task-button"
              onClick={() =>
                setShowModal(true)
              }
            >
              + Create Your First Event
            </button>

          </div>

        ) : (

          <div className="task-list">

            {workspaceEvents.map((event) => (

              <div
                className="task-item"
                key={event.id}
              >

                <div className="task-main-content">

                  <div className="task-content">

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        flexWrap: "wrap",
                      }}
                    >

                      <h3>
                        {event.title}
                      </h3>

                      {event.source === "AI" && (
                        <span
                          style={{
                            fontSize: "12px",
                            padding: "4px 8px",
                            borderRadius: "8px",
                            background:
                              "rgba(124, 58, 237, 0.12)",
                            color: "#7c3aed",
                            fontWeight: "600",
                          }}
                        >
                          🤖 AI
                        </span>
                      )}

                    </div>

                    {event.description && (
                      <p>
                        {event.description}
                      </p>
                    )}

                    <div className="task-meta">

                      <span className="due-date">
                        📅 {event.date}
                      </span>

                      {event.time && (
                        <span className="status">
                          🕐 {event.time}
                          {event.endTime &&
                            ` - ${event.endTime}`}
                        </span>
                      )}

                      {event.location && (
                        <span className="due-date">
                          📍 {event.location}
                        </span>
                      )}

                    </div>

                    {/* PARTICIPANTS */}

                    {event.participants &&
                      event.participants.length >
                        0 && (

                        <div
                          style={{
                            marginTop: "8px",
                            fontSize: "13px",
                            opacity: 0.85,
                          }}
                        >
                          👥{" "}
                          {event.participants.join(
                            ", "
                          )}
                        </div>

                      )}

                  </div>

                  <button
                    className="delete-button"
                    onClick={() =>
                      handleDeleteEvent(
                        event.id
                      )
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

      {/* =================================================
          CREATE EVENT MODAL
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

            <div className="modal-header">

              <div>
                <h2>
                  Create Event
                </h2>

                <p>
                  Add an event to your workspace
                  calendar.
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

              {/* TITLE */}

              <div className="form-group">

                <label>
                  Event Title
                </label>

                <input
                  type="text"
                  value={title}
                  onChange={(event) =>
                    setTitle(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Project Meeting"
                />

              </div>

              {/* DESCRIPTION */}

              <div className="form-group">

                <label>
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target.value
                    )
                  }
                  placeholder="Event details..."
                  rows="3"
                />

              </div>

              {/* DATE */}

              <div className="form-group">

                <label>
                  Date
                </label>

                <input
                  type="date"
                  value={date}
                  onChange={(event) =>
                    setDate(
                      event.target.value
                    )
                  }
                />

              </div>

              {/* TIME */}

              <div className="form-group">

                <label>
                  Start Time
                </label>

                <input
                  type="time"
                  value={time}
                  onChange={(event) =>
                    setTime(
                      event.target.value
                    )
                  }
                />

              </div>

              {/* END TIME */}

              <div className="form-group">

                <label>
                  End Time
                </label>

                <input
                  type="time"
                  value={endTime}
                  onChange={(event) =>
                    setEndTime(
                      event.target.value
                    )
                  }
                />

              </div>

              {/* LOCATION */}

              <div className="form-group">

                <label>
                  Location
                </label>

                <input
                  type="text"
                  value={location}
                  onChange={(event) =>
                    setLocation(
                      event.target.value
                    )
                  }
                  placeholder="e.g. College / Online"
                />

              </div>

              {/* PARTICIPANTS */}

              <div className="form-group">

                <label>
                  Participants
                </label>

                <input
                  type="text"
                  value={participants}
                  onChange={(event) =>
                    setParticipants(
                      event.target.value
                    )
                  }
                  placeholder="e.g. Rahul, Abhishek"
                />

                <small
                  style={{
                    opacity: 0.65,
                    marginTop: "4px",
                  }}
                >
                  Separate multiple people
                  with commas.
                </small>

              </div>

              {/* ACTIONS */}

              <div className="modal-actions">

                <button
                  className="cancel-button"
                  onClick={() => {
                    resetForm();
                    setShowModal(false);
                  }}
                >
                  Cancel
                </button>

                <button
                  className="create-button"
                  onClick={
                    handleCreateEvent
                  }
                >
                  Create Event
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Calendar;