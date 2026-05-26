// test_api.js
// Node script to test adding a member via the API using built-in fetch (Node 18+)
const url = 'http://localhost:5000/api/teams/coe/members';
const data = {
    employee_id: 'test123',
    name: 'Test User',
    email: 'test@example.com',
    phone: '+1234567890',
    designation: 'Developer'
};
fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
})
    .then(res => res.json().then(body => console.log('Status:', res.status, 'Body:', body)))
    .catch(err => console.error('Error:', err));
