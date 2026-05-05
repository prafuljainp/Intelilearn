import React, { useEffect, useState } from "react";
import * as API from "../../api/APICalls";

interface Student {
  _id: string;
  name: string;
  email: string;
}

const TeacherDashboard: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, { test1: number; test2: number }>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadStudents = async () => {
      try {
        const data = await API.getStudents();
        setStudents(data);
      } catch (err) {
        console.error("Failed to load students", err);
      }
    };

    loadStudents();
  }, []);

  const handleChange = (studentId: string, field: "test1" | "test2", value: number) => {
    setMarks((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const handleSave = async (studentId: string) => {
    try {
      setLoading(true);
      const data = marks[studentId];

      await API.updateStudentMarks({
        studentId,
        test1: data?.test1 ?? 0,
        test2: data?.test2 ?? 0
      });

      alert("Marks saved successfully");
    } catch (err) {
      console.error("Failed to save marks", err);
      alert("Error saving marks");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Teacher Dashboard – Student Marks</h2>

      <table border={1} cellPadding={8} cellSpacing={0}>
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Email</th>
            <th>Test 1</th>
            <th>Test 2</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student._id}>
              <td>{student.name}</td>
              <td>{student.email}</td>
              <td>
                <input
                  type="number"
                  value={marks[student._id]?.test1 ?? ""}
                  onChange={(e) =>
                    handleChange(student._id, "test1", Number(e.target.value))
                  }
                />
              </td>
              <td>
                <input
                  type="number"
                  value={marks[student._id]?.test2 ?? ""}
                  onChange={(e) =>
                    handleChange(student._id, "test2", Number(e.target.value))
                  }
                />
              </td>
              <td>
                <button onClick={() => handleSave(student._id)} disabled={loading}>
                  Save
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TeacherDashboard;
