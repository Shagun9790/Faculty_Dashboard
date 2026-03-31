import React, { useEffect, useState } from "react";

export default function StudentLearning() {
  const [nodes, setNodes] = useState([]);
  const [progress, setProgress] = useState({});

  // 🔹 Fetch data
  useEffect(() => {
    fetch("http://127.0.0.1:8000/nodes/")
      .then((res) => res.json())
      .then((nodeData) => {
        fetch("http://127.0.0.1:8000/progress/?student_id=1")
          .then((res) => res.json())
          .then((progressData) => {
            setNodes(nodeData);
            setProgress(progressData);
          });
      });
  }, []);

  // 🔹 Attempt node
  const handleAttempt = (nodeId, unlocked) => {
    if (!unlocked) {
      alert("🔒 This topic is locked!");
      return;
    }

    const score = Math.random();

    fetch("http://127.0.0.1:8000/progress/update/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        student_id: 1,
        node_id: nodeId,
        score: score,
      }),
    })
      .then((res) => res.json())
      .then(() => {
        window.location.reload();
      });
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Student Learning</h1>

      <div className="grid grid-cols-3 gap-6">
        {nodes.map((node) => {
          const p = progress[node.id] || {};
          const unlocked = p.unlocked || false;
          const mastery = p.mastery || 0;

          return (
            <div
              key={node.id}
              className={`p-5 rounded shadow ${
                unlocked ? "bg-green-200" : "bg-gray-300"
              }`}
            >
              <h2 className="text-lg font-semibold mb-2">
                {unlocked ? node.data.label : "🔒 " + node.data.label}
              </h2>

              <p className="mb-2">
                Mastery: {Math.round(mastery * 100)}%
              </p>

              <button
                onClick={() => handleAttempt(node.id, unlocked)}
                className={`px-4 py-2 rounded ${
                  unlocked
                    ? "bg-blue-500 text-white"
                    : "bg-gray-500 text-white cursor-not-allowed"
                }`}
              >
                Attempt
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}