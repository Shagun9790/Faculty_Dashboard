export default function Analytics() {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-4">Analytics</h1>
  
        <div className="grid grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded shadow">
            <h2>Students</h2>
            <p>120</p>
          </div>
  
          <div className="bg-white p-5 rounded shadow">
            <h2>Completion Rate</h2>
            <p>85%</p>
          </div>
  
          <div className="bg-white p-5 rounded shadow">
            <h2>Performance</h2>
            <p>Good</p>
          </div>
        </div>
      </div>
    );
  }