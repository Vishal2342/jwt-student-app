
import React, { useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import "./App.css";

// Backend API URL
const API = "https://jwt-student-app-804d.onrender.com/api";

function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");

    // Error message helper
    const getErrorMessage = (error, fallback) => {
        return (
            error.response?.data?.message ||
            error.message ||
            fallback
        );
    };

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                {
                    username: username.trim(),
                    password
                }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setMessage("Login successful!");

            setPassword("");

            await fetchStudents(receivedToken);

        } catch (error) {
            console.error("Login error:", error);

            setMessage(
                getErrorMessage(
                    error,
                    "Login failed. Please check your connection."
                )
            );
        }
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students || []);

        } catch (error) {
            console.error("Fetch students error:", error);

            setMessage(
                getErrorMessage(
                    error,
                    "Unable to fetch students."
                )
            );
        }
    };

    // Add student with duplicate checking
    const addStudent = async (e) => {
        e.preventDefault();

        const studentName = name.trim();
        const studentCourse = course.trim();

        if (!studentName || !studentCourse) {
            return;
        }

        // Check for duplicate name and course
        const duplicate = students.some(
            (student) =>
                student.name.trim().toLowerCase() ===
                    studentName.toLowerCase() &&
                student.course.trim().toLowerCase() ===
                    studentCourse.toLowerCase()
        );

        if (duplicate) {
            Swal.fire({
                icon: "warning",
                title: "Duplicate Student!",
                text: "A student with this name and course already exists.",
                confirmButtonText: "Got it",
                confirmButtonColor: "#e65c00"
            });

            return;
        }

        try {
            await axios.post(
                `${API}/students`,
                {
                    name: studentName,
                    course: studentCourse
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setName("");
            setCourse("");
            setMessage("");

            await fetchStudents();

            Swal.fire({
                icon: "success",
                title: "Student Added!",
                text: "Student details saved successfully.",
                confirmButtonColor: "#198754",
                timer: 1800,
                showConfirmButton: false
            });

        } catch (error) {
            console.error("Add student error:", error);

            Swal.fire({
                icon: "error",
                title: "Unable to Add Student",
                text: getErrorMessage(
                    error,
                    "Something went wrong while adding the student."
                ),
                confirmButtonColor: "#d33"
            });
        }
    };

    // Delete student
    const deleteStudent = async (id) => {
        const result = await Swal.fire({
            icon: "warning",
            title: "Delete Student?",
            text: "This action cannot be undone.",
            showCancelButton: true,
            confirmButtonText: "Yes, delete",
            cancelButtonText: "Cancel",
            confirmButtonColor: "#d33"
        });

        if (!result.isConfirmed) {
            return;
        }

        try {
            await axios.delete(
                `${API}/students/${id}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            await fetchStudents();

            Swal.fire({
                icon: "success",
                title: "Deleted!",
                text: "Student deleted successfully.",
                timer: 1500,
                showConfirmButton: false
            });

        } catch (error) {
            console.error("Delete student error:", error);

            Swal.fire({
                icon: "error",
                title: "Delete Failed",
                text: getErrorMessage(
                    error,
                    "Unable to delete student."
                )
            });
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");

        setToken("");
        setStudents([]);
        setUsername("");
        setPassword("");
        setName("");
        setCourse("");
        setMessage("Logged out successfully");
    };

    return (
        <div className="container">

            <h1>Secure Student Management</h1>

            <p className="message">{message}</p>

            {!token ? (

                <form onSubmit={handleLogin} className="login">

                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) =>
                            setUsername(e.target.value)
                        }
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                    />

                    <button type="submit">
                        Login
                    </button>

                </form>

            ) : (

                <div>

                    <h2>Student Dashboard</h2>

                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>
                        Logout
                    </button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    <form
                        onSubmit={addStudent}
                        className="add-form"
                    >

                        <h3>Add New Student</h3>

                        <input
                            type="text"
                            placeholder="Student Name"
                            value={name}
                            onChange={(e) =>
                                setName(e.target.value)
                            }
                            required
                        />

                        <input
                            type="text"
                            placeholder="Course"
                            value={course}
                            onChange={(e) =>
                                setCourse(e.target.value)
                            }
                            required
                        />

                        <div className="form-buttons">

                            <button type="submit">
                                Add Student
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setName("");
                                    setCourse("");
                                }}
                            >
                                Clear
                            </button>

                        </div>

                    </form>

                    <h3>Student List</h3>

                    <table>

                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {students.map((student) => (

                                <tr key={student.id}>

                                    <td>{student.id}</td>

                                    <td>{student.name}</td>

                                    <td>{student.course}</td>

                                    <td>
                                        <button
                                            onClick={() =>
                                                deleteStudent(student.id)
                                            }
                                        >
                                            Delete
                                        </button>
                                    </td>

                                </tr>

                            ))}

                        </tbody>

                    </table>

                </div>

            )}

        </div>
    );
}

export default App;
