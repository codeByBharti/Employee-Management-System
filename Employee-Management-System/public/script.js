const form = document.getElementById("employeeForm");
const table = document.getElementById("employeeTable");
const message = document.getElementById("message");
let employees = [];

async function loadEmployees() {
  try {
    const response = await fetch("/api/employees");
    employees = await response.json();
    displayEmployees();
  } catch (error) {
    table.innerHTML = '<tr><td colspan="9">Could not connect to server.</td></tr>';
  }
}

function displayEmployees() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const department = document.getElementById("departmentFilter").value;
  const filtered = employees.filter(emp =>
    (emp.employee_id.toLowerCase().includes(search) || emp.full_name.toLowerCase().includes(search)) &&
    (!department || emp.department === department)
  );
  document.getElementById("employeeCount").textContent = `${filtered.length} employee(s) found`;
  if (!filtered.length) {
    table.innerHTML = '<tr><td colspan="9">No employee records found.</td></tr>';
    return;
  }
  table.innerHTML = "";
  filtered.forEach(emp => {
    const tr = document.createElement("tr");
    const values = [emp.employee_id, emp.full_name, emp.email, emp.phone, emp.department, emp.designation,
      String(emp.joining_date).slice(0, 10), "₹" + Number(emp.salary).toLocaleString("en-IN")];
    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });
    const action = document.createElement("td");
    const edit = document.createElement("button");
    edit.textContent = "Edit"; edit.className = "edit"; edit.onclick = () => editEmployee(emp);
    const del = document.createElement("button");
    del.textContent = "Delete"; del.className = "delete"; del.onclick = () => deleteEmployee(emp.id);
    action.append(edit, del); tr.appendChild(action); table.appendChild(tr);
  });
}

function getFormData() {
  return {
    full_name: document.getElementById("full_name").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    department: document.getElementById("department").value,
    designation: document.getElementById("designation").value.trim(),
    joining_date: document.getElementById("joining_date").value,
    salary: document.getElementById("salary").value
  };
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = getFormData();
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(data.email)) return showMessage("Enter a valid email.", true);
  if (!/^\\d{10}$/.test(data.phone)) return showMessage("Phone number must be exactly 10 digits.", true);
  const id = document.getElementById("editId").value;
  try {
    const response = await fetch(id ? `/api/employees/${id}` : "/api/employees", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) return showMessage(result.message || "Something went wrong.", true);
    showMessage(result.message + (result.employee_id ? ` Employee ID: ${result.employee_id}` : ""));
    resetForm();
    loadEmployees();
  } catch (error) { showMessage("Server connection failed.", true); }
});

function editEmployee(emp) {
  document.getElementById("editId").value = emp.id;
  ["full_name", "email", "phone", "department", "designation", "salary"].forEach(key => {
    document.getElementById(key).value = emp[key];
  });
  document.getElementById("joining_date").value = String(emp.joining_date).slice(0, 10);
  document.getElementById("formHeading").textContent = "Edit Employee";
  document.getElementById("saveButton").textContent = "Update Employee";
  document.getElementById("cancelButton").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteEmployee(id) {
  if (!confirm("Are you sure you want to delete this employee?")) return;
  const response = await fetch(`/api/employees/${id}`, { method: "DELETE" });
  const result = await response.json();
  showMessage(result.message, !response.ok);
  loadEmployees();
}

function resetForm() {
  form.reset();
  document.getElementById("editId").value = "";
  document.getElementById("formHeading").textContent = "Add New Employee";
  document.getElementById("saveButton").textContent = "Add Employee";
  document.getElementById("cancelButton").hidden = true;
}
function showMessage(text, error = false) {
  message.textContent = text;
  message.className = "message " + (error ? "error" : "success");
}
document.getElementById("cancelButton").addEventListener("click", resetForm);
document.getElementById("searchInput").addEventListener("input", displayEmployees);
document.getElementById("departmentFilter").addEventListener("change", displayEmployees);
loadEmployees();