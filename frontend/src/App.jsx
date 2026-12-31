
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "./App.css";

const API = "https://jwt-student-app-804d.onrender.com/api";

const showAlert = (options) =>
    Swal.fire({
        confirmButtonColor: "#8978f5",
        ...options
    });

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [token, setToken] = useState(
        () => localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [search, setSearch] = useState("");

    const [loginLoading, setLoginLoading] = useState(false);
    const [fetchLoading, setFetchLoading] = useState(false);
    const [addLoading, setAddLoading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [message, setMessage] = useState("");

    // Live clock
    const [currentTime, setCurrentTime] = useState(() => new Date());

    // Recent activity for the current browser session
    const [activities, setActivities] = useState([]);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const addActivity = (type, title, detail) => {
        const activity = {
            id: `${Date.now()}-${Math.random()}`,
            type,
            title,
            detail,
            timestamp: new Date()
        };

        setActivities((previous) =>
            [activity, ...previous].slice(0, 6)
        );
    };

    const getGreeting = () => {
        const hour = currentTime.getHours();

        if (hour < 12) return "Good morning";
        if (hour < 17) return "Good afternoon";
        if (hour < 21) return "Good evening";

        return "Good night";
    };

    const formattedDate = currentTime.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    const formattedTime = currentTime.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });

    const getActivityTime = (timestamp) =>
        timestamp.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });

    const getErrorMessage = (error, fallback) => {
        if (error.response) {
            return error.response.data?.message || fallback;
        }

        if (error.request) {
            return "Unable to reach the server. Please try again.";
        }

        return error.message || fallback;
    };

    const authConfig = (jwtToken = token) => ({
        headers: {
            Authorization: `Bearer ${jwtToken}`
        }
    });

    const clearSession = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setPassword("");
        setName("");
        setCourse("");
        setSearch("");
        setMessage("");
        setShowPassword(false);
        setActivities([]);
    };

    const handleExpiredSession = async () => {
        clearSession();

        await showAlert({
            icon: "warning",
            title: "Session expired",
            text: "Please log in again to continue."
        });
    };

    const fetchStudents = async (jwtToken = token) => {
        try {
            setFetchLoading(true);

            const response = await axios.get(
                `${API}/students`,
                authConfig(jwtToken)
            );

            setStudents(
                Array.isArray(response.data.students)
                    ? response.data.students
                    : []
            );

            setMessage("");
            return true;
        } catch (error) {
            console.error("Fetch students error:", error);

            if ([401, 403].includes(error.response?.status)) {
                await handleExpiredSession();
                return false;
            }

            setMessage(
                getErrorMessage(error, "Unable to fetch student records.")
            );

            return false;
        } finally {
            setFetchLoading(false);
        }
    };

    // Restore student records when a saved session is present.
    useEffect(() => {
        const savedToken = localStorage.getItem("token");

        if (savedToken) {
            fetchStudents(savedToken);
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();

        const cleanUsername = username.trim();

        if (!cleanUsername || !password) {
            await showAlert({
                icon: "warning",
                title: "Missing credentials",
                text: "Please enter both your username and password."
            });
            return;
        }

        try {
            setLoginLoading(true);

            const response = await axios.post(`${API}/login`, {
                username: cleanUsername,
                password
            });

            const receivedToken = response.data.token;

            if (!receivedToken) {
                throw new Error(
                    "The server did not return an authentication token."
                );
            }

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setUsername(cleanUsername);
            setPassword("");

            const fetched = await fetchStudents(receivedToken);

            if (!fetched) return;

            addActivity(
                "login",
                "Administrator signed in",
                `Welcome back, ${cleanUsername}`
            );

            await showAlert({
                icon: "success",
                title: "Welcome back!",
                text: "You have successfully signed in.",
                timer: 1500,
                showConfirmButton: false
            });
        } catch (error) {
            console.error("Login error:", error);

            await showAlert({
                icon: "error",
                title: "Login failed",
                text: getErrorMessage(
                    error,
                    "Please check your credentials and try again."
                )
            });
        } finally {
            setLoginLoading(false);
        }
    };

    const addStudent = async (e) => {
        e.preventDefault();

        const studentName = name.trim();
        const studentCourse = course.trim();

        if (!studentName || !studentCourse) {
            await showAlert({
                icon: "warning",
                title: "Missing information",
                text: "Please enter both the student's name and course."
            });
            return;
        }

        const duplicate = students.some(
            (student) =>
                String(student.name || "").trim().toLowerCase() ===
                    studentName.toLowerCase() &&
                String(student.course || "").trim().toLowerCase() ===
                    studentCourse.toLowerCase()
        );

        if (duplicate) {
            await showAlert({
                icon: "warning",
                title: "Duplicate student",
                text: "This student already exists in the selected course."
            });
            return;
        }

        try {
            setAddLoading(true);

            await axios.post(
                `${API}/students`,
                {
                    name: studentName,
                    course: studentCourse
                },
                authConfig()
            );

            setName("");
            setCourse("");

            const refreshed = await fetchStudents();

            if (!refreshed) return;

            addActivity(
                "add",
                "Student added",
                `${studentName} · ${studentCourse}`
            );

            await showAlert({
                icon: "success",
                title: "Student added",
                text: "The student record has been saved.",
                timer: 1500,
                showConfirmButton: false
            });
        } catch (error) {
            console.error("Add student error:", error);

            if ([401, 403].includes(error.response?.status)) {
                await handleExpiredSession();
                return;
            }

            await showAlert({
                icon: "error",
                title: "Unable to add student",
                text: getErrorMessage(error, "Something went wrong.")
            });
        } finally {
            setAddLoading(false);
        }
    };

    const deleteStudent = async (id) => {
        const student = students.find(
            (item) => String(item.id) === String(id)
        );

        const result = await showAlert({
            icon: "warning",
            title: "Delete this student?",
            text: "This action cannot be undone.",
            showCancelButton: true,
            confirmButtonText: "Delete student",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#e05c70"
        });

        if (!result.isConfirmed) return;

        try {
            setDeletingId(id);

            await axios.delete(
                `${API}/students/${id}`,
                authConfig()
            );

            const refreshed = await fetchStudents();

            if (!refreshed) return;

            addActivity(
                "delete",
                "Student deleted",
                student
                    ? `${student.name} · ${student.course}`
                    : `Student record #${id}`
            );

            await showAlert({
                icon: "success",
                title: "Student deleted",
                timer: 1300,
                showConfirmButton: false
            });
        } catch (error) {
            console.error("Delete student error:", error);

            if ([401, 403].includes(error.response?.status)) {
                await handleExpiredSession();
                return;
            }

            await showAlert({
                icon: "error",
                title: "Delete failed",
                text: getErrorMessage(error, "Unable to delete student.")
            });
        } finally {
            setDeletingId(null);
        }
    };

    const logout = async () => {
        const result = await showAlert({
            icon: "question",
            title: "End your session?",
            text: "You will need to log in again to access the dashboard.",
            showCancelButton: true,
            confirmButtonText: "Log out",
            cancelButtonText: "Stay",
            confirmButtonColor: "#e05c70"
        });

        if (!result.isConfirmed) return;

        clearSession();

        await showAlert({
            icon: "success",
            title: "Signed out",
            timer: 1200,
            showConfirmButton: false
        });
    };

    const filteredStudents = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return students;

        return students.filter((student) =>
            String(student.name || "").toLowerCase().includes(query) ||
            String(student.course || "").toLowerCase().includes(query)
        );
    }, [students, search]);

    const courseBreakdown = useMemo(() => {
        const counts = {};

        students.forEach((student) => {
            const label = String(student.course || "Unspecified").trim();
            counts[label] = (counts[label] || 0) + 1;
        });

        return Object.entries(counts)
            .map(([label, count]) => ({
                label,
                count,
                percentage: students.length
                    ? Math.round((count / students.length) * 100)
                    : 0
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [students]);

    const uniqueCourses = useMemo(() => {
        return new Set(
            students.map((student) =>
                String(student.course || "Unspecified")
                    .trim()
                    .toLowerCase()
            )
        ).size;
    }, [students]);

    const scrollToSection = (section) => {
        document.getElementById(section)?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    if (!token) {
        return (
            <main className="auth-page">
                <div className="auth-orb auth-orb-one" />
                <div className="auth-orb auth-orb-two" />
                <div className="auth-grid" />

                <section className="auth-card">
                    <div className="auth-brand-row">
                        <div className="brand-mark">S</div>
                        <div className="auth-brand">
                            STUDENT<span>OS</span>
                        </div>
                    </div>

                    <div className="auth-heading">
                        <span className="eyebrow">SECURE ADMINISTRATION</span>
                        <h1>Welcome<br />back.</h1>
                        <p>
                            Your student management workspace,
                            ready when you are.
                        </p>
                    </div>

                    <form onSubmit={handleLogin} className="auth-form">
                        <label htmlFor="username">Username</label>
                        <input
                            id="username"
                            type="text"
                            placeholder="Enter your username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            disabled={loginLoading}
                        />

                        <label htmlFor="password">Password</label>
                        <div className="auth-password">
                            <input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                autoComplete="current-password"
                                disabled={loginLoading}
                            />
                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword((prev) => !prev)}
                                disabled={loginLoading}
                            >
                                {showPassword ? "Hide" : "Show"}
                            </button>
                        </div>

                        <button
                            className="primary-button auth-submit"
                            type="submit"
                            disabled={loginLoading}
                        >
                            {loginLoading ? "Authenticating..." : "Sign in"}
                            <span>↗</span>
                        </button>
                    </form>

                    <div className="auth-footer">
                        <span className="status-dot" />
                        Protected with JWT authentication
                    </div>
                </section>

                <p className="auth-copyright">
                    STUDENT OS <span>•</span> MANAGEMENT CONSOLE
                </p>
            </main>
        );
    }

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="sidebar-brand">
                    <div className="brand-mark">S</div>
                    <div className="brand-name">
                        STUDENT<span>OS</span>
                    </div>
                </div>

                <div className="sidebar-label">WORKSPACE</div>

                <nav className="sidebar-nav">
                    <button
                        className="nav-item active"
                        onClick={() => scrollToSection("overview")}
                    >
                        <span className="nav-icon">◫</span>
                        <span>Overview</span>
                    </button>

                    <button
                        className="nav-item"
                        onClick={() => scrollToSection("students")}
                    >
                        <span className="nav-icon">▤</span>
                        <span>Students</span>
                        <span className="nav-count">{students.length}</span>
                    </button>
                </nav>

                <div className="sidebar-bottom">
                    <div className="sidebar-security">
                        <div className="security-icon">⌑</div>
                        <div className="security-copy">
                            <strong>Secure session</strong>
                            <span>JWT authenticated</span>
                        </div>
                        <span className="status-dot" />
                    </div>

                    <div className="profile-card">
                        <div className="avatar">
                            {(username || "A").charAt(0).toUpperCase()}
                        </div>
                        <div className="profile-details">
                            <strong>{username || "Administrator"}</strong>
                            <span>Administrator</span>
                        </div>
                        <button
                            className="logout-icon"
                            onClick={logout}
                            title="Log out"
                            aria-label="Log out"
                        >
                            ↗
                        </button>
                    </div>
                </div>
            </aside>

            <main className="main-content">
                <header className="topbar">
                    <div className="breadcrumb">
                        Workspace <span>/</span> Overview
                    </div>

                    <div className="topbar-right">
                        <div className="topbar-clock">
                            <span className="status-dot" />
                            <span>{formattedTime}</span>
                        </div>

                        <div className="topbar-avatar">
                            {(username || "A").charAt(0).toUpperCase()}
                        </div>

                        <button
                            className="topbar-logout"
                            onClick={logout}
                            title="Log out"
                            aria-label="Log out"
                        >
                            ↗
                        </button>
                    </div>
                </header>

                <div className="page-content">
                    <section className="hero-section" id="overview">
                        <div className="hero-copy">
                            <span className="eyebrow">YOUR WORKSPACE</span>
                            <h1>
                                {getGreeting()},
                                <span> {username || "Administrator"}.</span>
                            </h1>
                            <p>
                                Your student records, courses and workspace
                                activity at a glance.
                            </p>
                            <div className="hero-meta">
                                <span className="hero-meta-icon">◷</span>
                                {formattedDate}
                                <span className="hero-meta-divider">•</span>
                                <span className="hero-live-time">
                                    {formattedTime}
                                </span>
                            </div>
                        </div>

                        <div className="hero-actions">
                            <div className="hero-status">
                                <span className="status-dot" />
                                Workspace active
                            </div>
                            <button
                                className="secondary-button refresh-button"
                                onClick={() => fetchStudents()}
                                disabled={fetchLoading}
                            >
                                <span className={fetchLoading ? "spin" : ""}>↻</span>
                                {fetchLoading ? "Refreshing" : "Refresh data"}
                            </button>
                        </div>

                        <div className="hero-decoration">S</div>
                    </section>

                    {message && (
                        <div className="inline-message">
                            <span>!</span>
                            {message}
                            <button onClick={() => setMessage("")}>×</button>
                        </div>
                    )}

                    <div className="section-heading">
                        <div>
                            <span className="eyebrow">AT A GLANCE</span>
                            <h2>Overview</h2>
                        </div>
                        <span className="section-note">Live record summary</span>
                    </div>

                    <section className="stats-grid">
                        <article className="stat-card stat-primary">
                            <div className="stat-top">
                                <span>Total students</span>
                                <span className="stat-icon purple">♙</span>
                            </div>
                            <div className="stat-value">{students.length}</div>
                            <div className="stat-bottom">
                                <span className="stat-caption">
                                    Registered student records
                                </span>
                                <span className="stat-trend">01</span>
                            </div>
                            <div className="stat-accent-line" />
                        </article>

                        <article className="stat-card">
                            <div className="stat-top">
                                <span>Courses</span>
                                <span className="stat-icon blue">▤</span>
                            </div>
                            <div className="stat-value">{uniqueCourses}</div>
                            <div className="stat-bottom">
                                <span className="stat-caption">
                                    Unique courses represented
                                </span>
                                <span className="stat-trend">02</span>
                            </div>
                            <div className="stat-accent-line blue-line" />
                        </article>

                        <article className="stat-card">
                            <div className="stat-top">
                                <span>Search results</span>
                                <span className="stat-icon green">⌕</span>
                            </div>
                            <div className="stat-value">
                                {filteredStudents.length}
                            </div>
                            <div className="stat-bottom">
                                <span className="stat-caption">
                                    Matching student records
                                </span>
                                <span className="stat-trend">03</span>
                            </div>
                            <div className="stat-accent-line green-line" />
                        </article>
                    </section>

                    <section className="insights-grid">
                        <article className="panel distribution-panel">
                            <div className="panel-heading">
                                <div>
                                    <span className="eyebrow">ACADEMIC OVERVIEW</span>
                                    <h2>Course distribution</h2>
                                    <p>
                                        Live breakdown of student enrolment
                                        across your courses.
                                    </p>
                                </div>
                                <span className="panel-icon">◉</span>
                            </div>

                            {courseBreakdown.length > 0 ? (
                                <div className="course-breakdown">
                                    {courseBreakdown.map((item, index) => (
                                        <div
                                            className="course-row"
                                            key={item.label}
                                        >
                                            <div className="course-row-top">
                                                <div className="course-label">
                                                    <span
                                                        className={`course-dot course-dot-${index + 1}`}
                                                    />
                                                    <strong>{item.label}</strong>
                                                </div>
                                                <span className="course-count">
                                                    {item.count}
                                                    <span>
                                                        {" "} / {students.length}
                                                        {" "}· {item.percentage}%
                                                    </span>
                                                </span>
                                            </div>

                                            <div
                                                className="course-track"
                                                role="progressbar"
                                                aria-label={`${item.label} distribution`}
                                                aria-valuenow={item.percentage}
                                                aria-valuemin="0"
                                                aria-valuemax="100"
                                            >
                                                <div
                                                    className={`course-fill course-fill-${index + 1}`}
                                                    style={{
                                                        width: `${item.percentage}%`
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="distribution-empty">
                                    <span>◉</span>
                                    <strong>No course data yet</strong>
                                    <p>
                                        Add student records to see the
                                        distribution.
                                    </p>
                                </div>
                            )}

                            <div className="distribution-footer">
                                <span>
                                    Showing top {courseBreakdown.length} courses
                                </span>
                                <span>
                                    {students.length} total enrolments
                                </span>
                            </div>
                        </article>

                        <article className="panel activity-panel">
                            <div className="panel-heading">
                                <div>
                                    <span className="eyebrow">WORKSPACE LOG</span>
                                    <h2>Recent activity</h2>
                                    <p>
                                        The latest actions in this session.
                                    </p>
                                </div>
                                <span className="panel-icon">◷</span>
                            </div>

                            {activities.length > 0 ? (
                                <div className="activity-list">
                                    {activities.map((activity) => (
                                        <div
                                            className="activity-item"
                                            key={activity.id}
                                        >
                                            <div
                                                className={`activity-icon activity-${activity.type}`}
                                            >
                                                {activity.type === "login"
                                                    ? "↗"
                                                    : activity.type === "add"
                                                        ? "+"
                                                        : "−"}
                                            </div>

                                            <div className="activity-content">
                                                <strong>{activity.title}</strong>
                                                <span>{activity.detail}</span>
                                                <time>
                                                    {getActivityTime(
                                                        activity.timestamp
                                                    )}
                                                </time>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="activity-empty">
                                    <span>◷</span>
                                    <strong>No activity yet</strong>
                                    <p>
                                        Add or delete a student to see activity
                                        appear here.
                                    </p>
                                </div>
                            )}

                            <div className="activity-footer">
                                <span className="status-dot" />
                                Session activity tracking
                            </div>
                        </article>
                    </section>

                    <div className="section-heading directory-heading">
                        <div>
                            <span className="eyebrow">MANAGE RECORDS</span>
                            <h2>Your directory</h2>
                        </div>
                        <span className="section-note">
                            {students.length} total records
                        </span>
                    </div>

                    <section className="workspace-grid">
                        <div className="panel student-panel" id="students">
                            <div className="panel-heading">
                                <div>
                                    <span className="eyebrow">STUDENT DATABASE</span>
                                    <h2>Student directory</h2>
                                    <p>
                                        Manage and review your registered students.
                                    </p>
                                </div>
                                <span className="record-badge">
                                    {students.length} records
                                </span>
                            </div>

                            <div className="table-toolbar">
                                <div className="search-box">
                                    <span>⌕</span>
                                    <input
                                        type="text"
                                        placeholder="Search by student or course..."
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        aria-label="Search students"
                                    />
                                    {search && (
                                        <button
                                            onClick={() => setSearch("")}
                                            aria-label="Clear search"
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                                <span className="results-label">
                                    {filteredStudents.length} shown
                                </span>
                            </div>

                            {filteredStudents.length === 0 ? (
                                <div className="empty-state">
                                    <div className="empty-icon">▤</div>
                                    <h3>
                                        {students.length === 0
                                            ? "Your directory is empty"
                                            : "No matching records"}
                                    </h3>
                                    <p>
                                        {students.length === 0
                                            ? "Add your first student to get started."
                                            : "Try another name or course."}
                                    </p>
                                </div>
                            ) : (
                                <div className="table-wrap">
                                    <table className="student-table">
                                        <thead>
                                            <tr>
                                                <th>Student</th>
                                                <th>Course</th>
                                                <th>Record ID</th>
                                                <th className="action-heading">
                                                    Action
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredStudents.map((student) => (
                                                <tr key={student.id}>
                                                    <td>
                                                        <div className="student-identity">
                                                            <div className="student-avatar">
                                                                {String(
                                                                    student.name || "?"
                                                                )
                                                                    .charAt(0)
                                                                    .toUpperCase()}
                                                            </div>
                                                            <strong>
                                                                {student.name}
                                                            </strong>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <span className="course-tag">
                                                            {student.course}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="record-id">
                                                            #{student.id}
                                                        </span>
                                                    </td>
                                                    <td className="action-cell">
                                                        <button
                                                            className="delete-button"
                                                            onClick={() =>
                                                                deleteStudent(
                                                                    student.id
                                                                )
                                                            }
                                                            disabled={
                                                                deletingId === student.id
                                                            }
                                                        >
                                                            {deletingId === student.id
                                                                ? "Deleting..."
                                                                : "Delete"}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <div className="table-footer">
                                <span>
                                    Showing {filteredStudents.length} of{" "}
                                    {students.length} students
                                </span>
                                <span className="footer-secure">
                                    <span className="status-dot" />
                                    Data protected
                                </span>
                            </div>
                        </div>

                        <aside className="panel add-panel" id="add-student">
                            <div className="panel-heading">
                                <div>
                                    <span className="eyebrow">NEW ENTRY</span>
                                    <h2>Add student</h2>
                                    <p>Create a new student record.</p>
                                </div>
                                <span className="add-icon">＋</span>
                            </div>

                            <form
                                onSubmit={addStudent}
                                className="student-form"
                            >
                                <label htmlFor="student-name">Full name</label>
                                <input
                                    id="student-name"
                                    type="text"
                                    placeholder="e.g. Alex Morgan"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    disabled={addLoading}
                                />

                                <label htmlFor="student-course">Course</label>
                                <input
                                    id="student-course"
                                    type="text"
                                    placeholder="e.g. Computer Science"
                                    value={course}
                                    onChange={(e) => setCourse(e.target.value)}
                                    disabled={addLoading}
                                />

                                <button
                                    className="primary-button add-submit"
                                    type="submit"
                                    disabled={addLoading}
                                >
                                    {addLoading
                                        ? "Adding student..."
                                        : "Create record"}
                                    <span>＋</span>
                                </button>

                                <button
                                    className="clear-button"
                                    type="button"
                                    onClick={() => {
                                        setName("");
                                        setCourse("");
                                    }}
                                    disabled={addLoading}
                                >
                                    Clear form
                                </button>
                            </form>

                            <div className="form-note">
                                <span>ⓘ</span>
                                Duplicate names within the same course are
                                checked before submission.
                            </div>
                        </aside>
                    </section>

                    <footer className="app-footer">
                        <span>
                            STUDENT OS
                            <span className="footer-separator"> / </span>
                            MANAGEMENT CONSOLE
                        </span>
                        <span>
                            Secure student management
                            <span className="footer-dot"> • </span>
                            JWT authentication
                        </span>
                    </footer>
                </div>
            </main>
        </div>
    );
}

export default App;
