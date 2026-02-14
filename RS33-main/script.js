/* === GALAXY HOSPITAL MASTER LOGIC === */

// Database Constants
const DB_PATIENTS = 'galaxy_patients';
const DB_DOCTORS = 'galaxy_doctors';
const DB_APPOINTMENTS = 'galaxy_appointments';
const CURRENT_USER = 'galaxy_current_user';

// Data Handlers
const loadDB = (key) => JSON.parse(localStorage.getItem(key)) || [];
const saveDB = (key, data) => localStorage.setItem(key, JSON.stringify(data));

// --- VALIDATION ENGINE ---
function validateName(text) {
    return /^[a-zA-Z\s.]{2,}$/.test(text); // No numbers
}

function validateContact(num) {
    return /^\d{10}$/.test(num); // Exactly 10 digits
}

// --- POPUP SYSTEM ---
function showPopup(title, msg) {
    const overlay = document.getElementById('universalPopup');
    if (overlay) {
        document.getElementById('popupTitle').innerText = title;
        document.getElementById('popupMsg').innerText = msg;
        overlay.style.display = 'flex';
    } else {
        alert(`${title}: ${msg}`);
    }
}

function closePopup() {
    document.getElementById('universalPopup').style.display = 'none';
}

// --- DROPDOWN LOADER ---
function loadDropdowns() {
    const pSel = document.getElementById('aptPatient');
    const dSel = document.getElementById('aptDoctor');
    if (!pSel || !dSel) return;

    pSel.innerHTML = '<option value="" disabled selected>Select Patient</option>';
    dSel.innerHTML = '<option value="" disabled selected>Select Doctor</option>';

    loadDB(DB_PATIENTS).forEach(p => pSel.innerHTML += `<option value="${p.name}">${p.name}</option>`);
    loadDB(DB_DOCTORS).forEach(d => dSel.innerHTML += `<option value="${d.name}">Dr. ${d.name}</option>`);
}

// --- LOGIN & AUTH (UPDATED LOGIC) ---
function loginSystem() {
    const role = document.getElementById('loginRole').value;
    const user = document.getElementById('loginUser').value.trim();
    const pass = document.getElementById('loginPass').value.trim();

    // Admin override
    if (role === 'admin') {
        if (user === 'admin' && pass === 'admin123') {
            sessionStorage.setItem(CURRENT_USER, JSON.stringify({ name: 'Admin', role: 'admin' }));
            window.location.href = 'index.html';
        } else {
            showPopup('Access Denied', 'Invalid Admin Credentials.');
        }
        return;
    }

    // Patient/Doctor Credentials: Name = User, Contact = Pass
    const dbKey = (role === 'patient') ? DB_PATIENTS : DB_DOCTORS;
    const accounts = loadDB(dbKey);
    const account = accounts.find(a => a.name.toLowerCase() === user.toLowerCase() && a.contact === pass);

    if (account) {
        sessionStorage.setItem(CURRENT_USER, JSON.stringify({ ...account, role: role }));
        window.location.href = role === 'patient' ? 'patient_dash.html' : 'doctor_dash.html';
    } else {
        showPopup('Login Failed', 'Invalid Name or Contact Number.\n(Password is your 10-digit contact).');
    }
}

function logout() {
    sessionStorage.clear();
    window.location.href = 'login.html';
}

function checkAuth(requiredRole) {
    const user = JSON.parse(sessionStorage.getItem(CURRENT_USER));
    if (!user) {
        window.location.href = 'login.html';
        return;
    }
    if (requiredRole && user.role !== requiredRole) {
        window.location.href = 'login.html';
    }
}

// --- REGISTRATION LOGIC ---
function registerPatient() {
    const name = document.getElementById('pname').value.trim();
    const age = document.getElementById('page').value.trim();
    const contact = document.getElementById('pcontact').value.trim();

    if (!validateName(name) || !validateContact(contact) || !age) {
        return showPopup('Error', 'Invalid Details. Contact must be 10 digits.');
    }

    const db = loadDB(DB_PATIENTS);
    db.push({ name, age, contact });
    saveDB(DB_PATIENTS, db);
    showPopup('Success', 'Patient Registered. They can now login with their Name and Contact.');
    renderTable('patient');
    document.getElementById('patientForm').reset();
}

function addDoctor() {
    const name = document.getElementById('dname').value.trim();
    const spec = document.getElementById('dspec').value.trim();
    const contact = document.getElementById('dcontact').value.trim();

    if (!validateName(name) || !validateName(spec) || !validateContact(contact)) {
        return showPopup('Error', 'Invalid Doctor Details.');
    }

    const db = loadDB(DB_DOCTORS);
    db.push({ name, spec, contact });
    saveDB(DB_DOCTORS, db);
    showPopup('Success', 'Doctor Registered. Login with Name and Contact.');
    renderTable('doctor');
    document.getElementById('dname').value = '';
    document.getElementById('dspec').value = '';
    document.getElementById('dcontact').value = '';
}

// --- BOOKING & BILLING ---
function bookAppointment() {
    const pName = document.getElementById('aptPatient').value;
    const dName = document.getElementById('aptDoctor').value;
    const date = document.getElementById('aptDate').value;

    if (!pName || !dName || !date) return showPopup('Error', 'Fill all fields.');

    const p = loadDB(DB_PATIENTS).find(x => x.name === pName);
    const d = loadDB(DB_DOCTORS).find(x => x.name === dName);

    const db = loadDB(DB_APPOINTMENTS);
    db.push({ pName: p.name, pContact: p.contact, dName: d.name, dContact: d.contact, date: date, amount: "0", type: 'appointment' });
    saveDB(DB_APPOINTMENTS, db);
    showPopup('Success', 'Appointment Scheduled.');
    renderTable('appointment');
}

function generateBill() {
    const pName = document.getElementById('aptPatient').value;
    const dName = document.getElementById('aptDoctor').value;
    const date = document.getElementById('aptDate').value;
    const amount = document.getElementById('aptAmount').value;

    if (!pName || !dName || !amount) return showPopup('Error', 'Enter amount.');

    const p = loadDB(DB_PATIENTS).find(x => x.name === pName);
    const d = loadDB(DB_DOCTORS).find(x => x.name === dName);

    const db = loadDB(DB_APPOINTMENTS);
    db.push({ pName: p.name, pContact: p.contact, dName: d.name, dContact: d.contact, date: date, amount: amount, type: 'bill' });
    saveDB(DB_APPOINTMENTS, db);
    showPopup('Success', 'Bill Generated.');
    renderTable('billing');
}

// --- RENDERING ---
function renderTable(view) {
    let tbody = document.getElementById('tableBody') || document.getElementById('doctorBody') || document.getElementById('aptBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const dbKey = (view === 'patient') ? DB_PATIENTS : (view === 'doctor') ? DB_DOCTORS : DB_APPOINTMENTS;
    const data = loadDB(dbKey);

    data.forEach((item, idx) => {
        let row = `<tr>`;
        if (view === 'patient') row += `<td>${item.name}</td><td>${item.age}</td><td>${item.contact}</td>`;
        else if (view === 'doctor') row += `<td>Dr. ${item.name}</td><td>${item.spec}</td><td>${item.contact}</td>`;
        else row += `<td>${item.pName}</td><td>Dr. ${item.dName}</td><td>${item.date}</td><td>₹${item.amount || 0}</td>`;
        
        row += `<td><button class="del-btn" onclick="deleteItem('${dbKey}', ${idx}, '${view}')">Delete</button></td></tr>`;
        tbody.innerHTML += row;
    });
}

function deleteItem(key, idx, view) {
    const data = loadDB(key);
    data.splice(idx, 1);
    saveDB(key, data);
    renderTable(view);
}

// --- DASHBOARD RENDERING (STRICT ISOLATION) ---
function renderDashTable() {
    const user = JSON.parse(sessionStorage.getItem(CURRENT_USER));
    const tbody = document.getElementById('dashTable');
    if (!user || !tbody) return;

    tbody.innerHTML = '';
    loadDB(DB_APPOINTMENTS).forEach(apt => {
        if (user.role === 'patient' && apt.pName === user.name) {
            tbody.innerHTML += `<tr><td>${apt.date}</td><td>Dr. ${apt.dName}</td><td>${apt.dContact}</td><td style="color:#00c6ff;">₹${apt.amount}</td></tr>`;
        }
        if (user.role === 'doctor' && apt.dName === user.name) {
            tbody.innerHTML += `<tr><td>${apt.date}</td><td>${apt.pName}</td><td>${apt.pContact}</td><td style="color:#7f00ff;">Scheduled</td></tr>`;
        }
    });
}

// --- INITIALIZATION ---
window.onload = function() {
    const path = window.location.pathname;
    if (path.includes('patients')) { checkAuth('admin'); renderTable('patient'); }
    else if (path.includes('doctors')) { checkAuth('admin'); renderTable('doctor'); }
    else if (path.includes('appointments')) { checkAuth('admin'); loadDropdowns(); renderTable('appointment'); }
    else if (path.includes('billing')) { checkAuth('admin'); loadDropdowns(); renderTable('billing'); }
    else if (path.includes('dash')) {
        const user = JSON.parse(sessionStorage.getItem(CURRENT_USER));
        if (user) document.getElementById('welcomeName').innerText = (user.role === 'doctor' ? "Dr. " : "Patient: ") + user.name;
        renderDashTable();
    }
};