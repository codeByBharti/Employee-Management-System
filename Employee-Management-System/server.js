const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "YOUR_MYSQL_PASSWORD",
  database: "employee_management",
  waitForConnections: true,
  connectionLimit: 10
});

async function generateEmployeeId() {
  const [rows] = await db.query("SELECT COUNT(*) AS total FROM employees");
  return "EMP-" + String(rows[0].total + 1).padStart(4, "0");
}

app.get("/api/employees", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM employees ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Could not load employees." });
  }
});

app.post("/api/employees", async (req, res) => {
  try {
    const { full_name, email, phone, department, designation, joining_date, salary } = req.body;
    if (!full_name || !email || !phone || !department || !designation || !joining_date || salary === "") {
      return res.status(400).json({ message: "Please fill all fields." });
    }
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (!/^\\d{10}$/.test(phone)) {
      return res.status(400).json({ message: "Phone number must contain 10 digits." });
    }
    if (Number(salary) < 0 || !Number.isFinite(Number(salary))) {
      return res.status(400).json({ message: "Enter a valid salary." });
    }

    const employee_id = await generateEmployeeId();
    await db.query(
      `INSERT INTO employees
       (employee_id, full_name, email, phone, department, designation, joining_date, salary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [employee_id, full_name, email, phone, department, designation, joining_date, salary]
    );
    res.status(201).json({ message: "Employee added successfully.", employee_id });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email or Employee ID already exists." });
    }
    res.status(500).json({ message: "Unable to add employee." });
  }
});

app.put("/api/employees/:id", async (req, res) => {
  try {
    const { full_name, email, phone, department, designation, joining_date, salary } = req.body;
    if (!full_name || !email || !phone || !department || !designation || !joining_date || salary === "") {
      return res.status(400).json({ message: "Please fill all fields." });
    }
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || !/^\\d{10}$/.test(phone)) {
      return res.status(400).json({ message: "Enter valid email and 10-digit phone number." });
    }
    const [result] = await db.query(
      `UPDATE employees SET full_name=?, email=?, phone=?, department=?, designation=?, joining_date=?, salary=?
       WHERE id=?`,
      [full_name, email, phone, department, designation, joining_date, salary, req.params.id]
    );
    const [check] = await db.query("SELECT id FROM employees WHERE id=?", [req.params.id]);
    if (!check.length) return res.status(404).json({ message: "Employee not found." });
    res.json({ message: "Employee updated successfully." });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email already belongs to another employee." });
    }
    res.status(500).json({ message: "Unable to update employee." });
  }
});

app.delete("/api/employees/:id", async (req, res) => {
  try {
    const [result] = await db.query("DELETE FROM employees WHERE id=?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Employee not found." });
    res.json({ message: "Employee deleted successfully." });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete employee." });
  }
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));