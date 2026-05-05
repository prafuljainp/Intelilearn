import React, { useEffect, useState } from "react";
import * as API from "../../api/APICalls";

const ParentMarks: React.FC = () => {
  const [marks, setMarks] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMarks = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user") || "{}");

        if (!user.childId) {
          setLoading(false);
          return;
        }

        const data = await API.getStudentMarks(user.childId);
        setMarks(data);
      } catch (err) {
        console.error("Failed to load child marks", err);
      } finally {
        setLoading(false);
      }
    };

    loadMarks();
  }, []);

  if (loading) return <p>Loading marks...</p>;
  if (!marks) return <p>No marks available</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h2>Child Test Marks</h2>
      <p><strong>Test 1:</strong> {marks.test1 ?? "-"}</p>
      <p><strong>Test 2:</strong> {marks.test2 ?? "-"}</p>
    </div>
  );
};

export default ParentMarks;
