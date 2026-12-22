'use strict';
const form = document.querySelector('form'),
  buttons = [...document.querySelectorAll('.tabs button')],
  error = document.querySelector('#err');
let signup = false;
function tab(n) {
  signup = !!n;
  buttons.forEach((b, i) => b.classList.toggle('on', i === n));
  document.querySelector('#code').hidden = !signup;
  form.elements.code.required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  document.querySelector('#title').textContent = signup ? 'Crea il profilo' : 'Entra nel ring';
  document.querySelector('#enter').textContent = signup ? 'Registrati →' : 'Accedi →';
  error.textContent = '';
}
buttons.forEach((b, i) => (b.onclick = () => tab(i)));
if (location.hash === '#registrati') tab(1);
form.onsubmit = async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  data.code = data.code.trim().toUpperCase();
  data.avatar = Math.floor(Math.random() * 14);
  const submit = document.querySelector('#enter');
  submit.disabled = true;
  try {
    const r = await fetch('/api/' + (signup ? 'signup' : 'login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!r.ok) throw Error((await r.json()).error);
    if (location.pathname === '/accesso.html' || location.hash === '#registrati') location.replace('/');
    else location.reload();
  } catch (err) {
    error.textContent = err.message;
  } finally {
    submit.disabled = false;
  }
};
