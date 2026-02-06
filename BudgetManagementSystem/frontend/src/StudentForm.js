import React, { useState } from "react";
import axios from "axios";

const StudentForm = () => {
    const [student, setStudent] = useState({
        name: "",
        email: "",
        course: ""
    });

    const handleChange = (e) => {
        setStudent({ ...student, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        axios
            .post("http://localhost:8080/students", student)
            .then((response) => {
                alert("Student added successfully!");
                console.log(response.data);
            })
            .catch((error) => {
                alert("Error saving student.");
                console.error(error);
            });
    };

    return (
        <form onSubmit={handleSubmit}>
            <h2>Add Student</h2>
            <input
                type="text"
                name="name"
                placeholder="Name"
                value={student.name}
                onChange={handleChange}
                required
            />
            <br />
            <input
                type="email"
                name="email"
                placeholder="Email"
                value={student.email}
                onChange={handleChange}
                required
            />
            <br />
            <input
                type="text"
                name="course"
                placeholder="Course"
                value={student.course}
                onChange={handleChange}
                required
            />
            <br />
            <button type="submit">Submit</button>
        </form>
    );
};

export default StudentForm;
