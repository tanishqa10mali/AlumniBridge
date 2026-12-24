import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.log("User data error");
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const adminName =
    user?.full_name ||
    user?.name ||
    user?.admin_name ||
    "Department Admin";

  const department =
    user?.department ||
    user?.target_department ||
    user?.admin_department ||
    "CS & IT";

  return (
    <div className="dashboard-page">

      {/* ================= HEADER ================= */}

      <header className="dashboard-header">

        <div className="college-brand">

          <div className="rit-logo">
            RIT
          </div>

          <div className="college-name">
            <h2>Rajarambapu Institute of Technology</h2>
            <p>AlumniBridge</p>
          </div>

        </div>


        <div className="header-right">

          <div className="admin-profile">

            <div className="profile-circle">
              {adminName.charAt(0).toUpperCase()}
            </div>

            <div className="profile-text">
              <strong>{adminName}</strong>
              <span>Department Admin</span>
            </div>

          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </header>


      {/* ================= MAIN ================= */}

      <main className="dashboard-container">

        {/* ================= WELCOME ================= */}

        <section className="welcome-card">

          <div className="welcome-content">

            <span className="welcome-label">
              DEPARTMENT ADMINISTRATOR
            </span>

            <h1>
              Welcome back, {adminName}
            </h1>

            <p>
              Manage students, faculty and alumni
              of the <b>{department}</b> department.
            </p>

          </div>


          <div className="department-box">

            <span>YOUR DEPARTMENT</span>

            <strong>{department}</strong>

          </div>

        </section>


        {/* ================= STATISTICS ================= */}

        <section className="stats-section">

          <div className="stat-card">

            <div className="stat-icon blue">
              👨‍🎓
            </div>

            <div>
              <span>Total Students</span>
              <h2>0</h2>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon yellow">
              👨‍🏫
            </div>

            <div>
              <span>Total Faculty</span>
              <h2>0</h2>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon green">
              🎓
            </div>

            <div>
              <span>Total Alumni</span>
              <h2>0</h2>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon orange">
              ⏳
            </div>

            <div>
              <span>Pending Requests</span>
              <h2>0</h2>
            </div>

          </div>

        </section>


        {/* ================= QUICK ACTIONS ================= */}

        <section className="section">

          <div className="section-title">

            <h2>Quick Actions</h2>

            <p>
              Manage your department activities
              from one place.
            </p>

          </div>


          <div className="action-grid">


            {/* STUDENTS */}

            <div
              className="action-card"
              onClick={() => navigate("/students")}
            >

              <div className="action-top">

                <div className="action-icon">
                  👨‍🎓
                </div>

                <span className="action-arrow">
                  →
                </span>

              </div>

              <h3>Student Management</h3>

              <p>
                Add, view and manage students
                in your department.
              </p>

            </div>


            {/* FACULTY */}

            <div
              className="action-card"
              onClick={() => navigate("/faculty")}
            >

              <div className="action-top">

                <div className="action-icon">
                  👨‍🏫
                </div>

                <span className="action-arrow">
                  →
                </span>

              </div>

              <h3>Faculty Management</h3>

              <p>
                Manage faculty members and
                teaching staff.
              </p>

            </div>


            {/* ALUMNI */}

            <div
              className="action-card"
              onClick={() => navigate("/alumni")}
            >

              <div className="action-top">

                <div className="action-icon">
                  🎓
                </div>

                <span className="action-arrow">
                  →
                </span>

              </div>

              <h3>Alumni Management</h3>

              <p>
                Review and manage alumni
                registration requests.
              </p>

            </div>


            {/* PROFILE */}

            <div
              className="action-card"
              onClick={() => navigate("/profile")}
            >

              <div className="action-top">

                <div className="action-icon">
                  👤
                </div>

                <span className="action-arrow">
                  →
                </span>

              </div>

              <h3>Admin Profile</h3>

              <p>
                View and manage your
                administrator profile.
              </p>

            </div>

          </div>

        </section>


        {/* ================= MANAGEMENT ================= */}

        <section className="bottom-section">


          <div className="management-card">

            <div className="card-heading">

              <div>
                <h2>Department Management</h2>

                <p>
                  Manage important department records
                </p>
              </div>

              <div className="yellow-line"></div>

            </div>


            {/* STUDENTS */}

            <div className="management-row">

              <div className="management-icon">
                👨‍🎓
              </div>

              <div className="management-info">

                <strong>Student Records</strong>

                <span>
                  Maintain student information
                </span>

              </div>

              <button
                onClick={() => navigate("/students")}
              >
                Manage
              </button>

            </div>


            {/* FACULTY */}

            <div className="management-row">

              <div className="management-icon">
                👨‍🏫
              </div>

              <div className="management-info">

                <strong>Faculty Records</strong>

                <span>
                  Maintain faculty information
                </span>

              </div>

              <button
                onClick={() => navigate("/faculty")}
              >
                Manage
              </button>

            </div>


            {/* ALUMNI */}

            <div className="management-row">

              <div className="management-icon">
                🎓
              </div>

              <div className="management-info">

                <strong>Alumni Requests</strong>

                <span>
                  Review alumni registrations
                </span>

              </div>

              <button
                onClick={() => navigate("/alumni")}
              >
                Review
              </button>

            </div>

          </div>


          {/* ================= DEPARTMENT CARD ================= */}

          <div className="department-card">

            <div className="small-title">
              DEPARTMENT
            </div>

            <div className="department-rit">
              RIT
            </div>

            <h2>{department}</h2>

            <p>
              Rajarambapu Institute of Technology
            </p>

            <div className="divider"></div>

            <div className="department-info">

              <div>
                <span>ROLE</span>
                <strong>Department Admin</strong>
              </div>

              <div>
                <span>STATUS</span>
                <strong className="active">
                  ● Active
                </strong>
              </div>

            </div>

          </div>

        </section>

      </main>


      {/* ================= FOOTER ================= */}

      <footer className="dashboard-footer">

        <span>
          © 2026 Rajarambapu Institute of Technology
        </span>

        <span>
          AlumniBridge
        </span>

      </footer>


      {/* ================= CSS ================= */}

      <style>{`

        * {
          box-sizing: border-box;
        }

        .dashboard-page {
          min-height: 100vh;
          background: #f5f7fb;
          color: #172033;
          font-family: Arial, Helvetica, sans-serif;
        }


        /* ================= HEADER ================= */

        .dashboard-header {
          height: 76px;
          background: white;
          border-bottom: 1px solid #e3e7ed;

          display: flex;
          align-items: center;
          justify-content: space-between;

          padding: 0 42px;

          box-shadow: 0 2px 8px rgba(0,0,0,0.04);
        }

        .college-brand {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .rit-logo {
          width: 48px;
          height: 48px;

          background: #063b91;
          color: #ffd500;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 6px;

          font-size: 17px;
          font-weight: 800;

          border-bottom: 4px solid #ffd500;
        }

        .college-name h2 {
          margin: 0;

          font-size: 17px;

          color: #063b91;
        }

        .college-name p {
          margin: 4px 0 0;

          font-size: 11px;

          color: #7b8492;
        }


        /* ================= HEADER RIGHT ================= */

        .header-right {
          display: flex;
          align-items: center;
          gap: 22px;
        }

        .admin-profile {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .profile-circle {
          width: 38px;
          height: 38px;

          border-radius: 50%;

          background: #063b91;
          color: white;

          display: flex;
          align-items: center;
          justify-content: center;

          font-weight: bold;
        }

        .profile-text strong {
          display: block;

          font-size: 13px;
        }

        .profile-text span {
          display: block;

          margin-top: 3px;

          font-size: 10px;

          color: #7b8492;
        }

        .logout-button {
          border: none;

          background: #063b91;
          color: white;

          padding: 10px 18px;

          border-radius: 5px;

          font-size: 12px;
          font-weight: 600;

          cursor: pointer;
        }

        .logout-button:hover {
          background: #052d70;
        }


        /* ================= MAIN ================= */

        .dashboard-container {
          max-width: 1400px;

          margin: auto;

          padding: 32px 42px 45px;
        }


        /* ================= WELCOME ================= */

        .welcome-card {
          min-height: 170px;

          background: #063b91;

          border-radius: 11px;

          padding: 30px 34px;

          display: flex;

          align-items: center;

          justify-content: space-between;

          color: white;

          position: relative;

          overflow: hidden;

          margin-bottom: 22px;
        }

        .welcome-card::after {
          content: "";

          position: absolute;

          width: 260px;
          height: 260px;

          border-radius: 50%;

          border: 45px solid rgba(255,213,0,0.12);

          right: -90px;
          top: -100px;
        }

        .welcome-content {
          position: relative;
          z-index: 2;
        }

        .welcome-label {
          color: #ffd500;

          font-size: 10px;

          font-weight: bold;

          letter-spacing: 1.5px;
        }

        .welcome-content h1 {
          margin: 9px 0 7px;

          font-size: 27px;
        }

        .welcome-content p {
          margin: 0;

          color: #dce7f7;

          font-size: 13px;
        }

        .department-box {
          position: relative;

          z-index: 2;

          background: white;

          color: #172033;

          min-width: 185px;

          padding: 15px 20px;

          border-radius: 8px;

          border-bottom: 4px solid #ffd500;
        }

        .department-box span {
          display: block;

          font-size: 9px;

          color: #7b8492;

          letter-spacing: 1px;
        }

        .department-box strong {
          display: block;

          margin-top: 5px;

          color: #063b91;

          font-size: 18px;
        }


        /* ================= STATS ================= */

        .stats-section {
          display: grid;

          grid-template-columns:
            repeat(4, 1fr);

          gap: 17px;

          margin-bottom: 35px;
        }

        .stat-card {
          background: white;

          border: 1px solid #e3e8ef;

          border-radius: 9px;

          padding: 19px;

          display: flex;

          align-items: center;

          gap: 14px;

          transition: 0.2s;
        }

        .stat-card:hover {
          transform: translateY(-2px);

          box-shadow:
            0 7px 18px rgba(0,0,0,0.07);
        }

        .stat-icon {
          width: 47px;
          height: 47px;

          border-radius: 8px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 20px;
        }

        .stat-icon.blue {
          background: #e8f0ff;
        }

        .stat-icon.yellow {
          background: #fff6cc;
        }

        .stat-icon.green {
          background: #e8f7ef;
        }

        .stat-icon.orange {
          background: #fff0e3;
        }

        .stat-card span {
          display: block;

          color: #7b8492;

          font-size: 11px;
        }

        .stat-card h2 {
          margin: 4px 0 0;

          font-size: 23px;

          color: #172033;
        }


        /* ================= SECTION ================= */

        .section {
          margin-bottom: 35px;
        }

        .section-title {
          margin-bottom: 17px;
        }

        .section-title h2 {
          margin: 0;

          font-size: 20px;

          color: #063b91;
        }

        .section-title p {
          margin: 5px 0 0;

          color: #7b8492;

          font-size: 12px;
        }


        /* ================= ACTIONS ================= */

        .action-grid {
          display: grid;

          grid-template-columns:
            repeat(4, 1fr);

          gap: 17px;
        }

        .action-card {
          background: white;

          border: 1px solid #e3e8ef;

          border-radius: 9px;

          padding: 21px;

          cursor: pointer;

          transition: 0.2s;
        }

        .action-card:hover {
          border-color: #063b91;

          transform: translateY(-3px);

          box-shadow:
            0 8px 20px rgba(6,59,145,0.09);
        }

        .action-top {
          display: flex;

          justify-content: space-between;

          align-items: center;
        }

        .action-icon {
          width: 43px;
          height: 43px;

          background: #edf3ff;

          border-radius: 7px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 19px;
        }

        .action-arrow {
          color: #063b91;

          font-size: 19px;

          font-weight: bold;
        }

        .action-card h3 {
          margin: 16px 0 7px;

          font-size: 15px;

          color: #172033;
        }

        .action-card p {
          margin: 0;

          color: #7b8492;

          font-size: 11px;

          line-height: 1.6;
        }


        /* ================= BOTTOM ================= */

        .bottom-section {
          display: grid;

          grid-template-columns:
            2fr 1fr;

          gap: 18px;
        }

        .management-card {
          background: white;

          border: 1px solid #e3e8ef;

          border-radius: 9px;

          padding: 23px;
        }

        .card-heading {
          position: relative;

          margin-bottom: 22px;
        }

        .card-heading h2 {
          margin: 0;

          color: #063b91;

          font-size: 18px;
        }

        .card-heading p {
          margin: 5px 0 0;

          color: #7b8492;

          font-size: 11px;
        }

        .yellow-line {
          width: 45px;
          height: 3px;

          background: #ffd500;

          margin-top: 9px;
        }

        .management-row {
          min-height: 65px;

          display: flex;

          align-items: center;

          gap: 13px;

          border-bottom: 1px solid #edf0f4;
        }

        .management-row:last-child {
          border-bottom: none;
        }

        .management-icon {
          width: 40px;
          height: 40px;

          background: #f0f4fa;

          border-radius: 7px;

          display: flex;
          align-items: center;
          justify-content: center;
        }

        .management-info {
          flex: 1;
        }

        .management-info strong {
          display: block;

          font-size: 12px;
        }

        .management-info span {
          display: block;

          margin-top: 3px;

          color: #7b8492;

          font-size: 10px;
        }

        .management-row button {
          border: none;

          background: #063b91;

          color: white;

          padding: 8px 13px;

          border-radius: 4px;

          font-size: 10px;

          cursor: pointer;
        }


        /* ================= DEPARTMENT ================= */

        .department-card {
          background: #063b91;

          color: white;

          border-radius: 9px;

          padding: 25px;

          position: relative;

          overflow: hidden;
        }

        .department-card::after {
          content: "";

          position: absolute;

          width: 180px;
          height: 180px;

          border-radius: 50%;

          border: 28px solid rgba(255,213,0,0.12);

          right: -75px;
          bottom: -80px;
        }

        .small-title {
          color: #ffd500;

          font-size: 9px;

          font-weight: bold;

          letter-spacing: 1.4px;
        }

        .department-rit {
          width: 43px;
          height: 43px;

          background: white;

          color: #063b91;

          border-radius: 6px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 14px;

          font-weight: 800;

          margin-top: 18px;
        }

        .department-card h2 {
          margin: 18px 0 5px;

          font-size: 23px;
        }

        .department-card > p {
          margin: 0;

          color: #cbdaf0;

          font-size: 11px;
        }

        .divider {
          height: 1px;

          background: rgba(255,255,255,0.18);

          margin: 23px 0;
        }

        .department-info {
          display: flex;

          gap: 35px;
        }

        .department-info span {
          display: block;

          color: #b8cae4;

          font-size: 8px;

          margin-bottom: 5px;
        }

        .department-info strong {
          font-size: 11px;
        }

        .active {
          color: #ffd500;
        }


        /* ================= FOOTER ================= */

        .dashboard-footer {
          height: 52px;

          background: white;

          border-top: 1px solid #e3e7ed;

          display: flex;

          align-items: center;

          justify-content: space-between;

          padding: 0 42px;

          color: #7b8492;

          font-size: 10px;
        }


        /* ================= RESPONSIVE ================= */

        @media (max-width: 1100px) {

          .stats-section {
            grid-template-columns:
              repeat(2, 1fr);
          }

          .action-grid {
            grid-template-columns:
              repeat(2, 1fr);
          }

          .bottom-section {
            grid-template-columns: 1fr;
          }

        }


        @media (max-width: 700px) {

          .dashboard-header {
            height: auto;

            padding: 15px 20px;

            flex-direction: column;

            align-items: flex-start;

            gap: 15px;
          }

          .header-right {
            width: 100%;

            justify-content: space-between;
          }

          .dashboard-container {
            padding: 20px 15px;
          }

          .welcome-card {
            flex-direction: column;

            align-items: flex-start;

            gap: 20px;
          }

          .department-box {
            width: 100%;
          }

          .stats-section {
            grid-template-columns: 1fr;
          }

          .action-grid {
            grid-template-columns: 1fr;
          }

          .dashboard-footer {
            padding: 0 15px;
          }

        }

      `}</style>

    </div>
  );
}

export default Dashboard;