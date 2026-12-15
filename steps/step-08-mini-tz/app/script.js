/* Шаг 08 · Бронирование аудиторий.
 * Использует наработки из шагов 6 (авторизация, валидация) и 7 (localStorage). */

var USERS_KEY = 'kitis-de:users';
var SESSION_KEY = 'kitis-de:session';
var BOOKINGS_KEY = 'kitis-de:bookings';

/* === Помощники для работы с данными (из шага 6/7) === */

function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; } catch (e) { return []; }
}

function saveUsers(list) {
  localStorage.setItem(USERS_KEY, JSON.stringify(list));
}

function getBookings() {
  try { return JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || []; } catch (e) { return []; }
}

function saveBookings(list) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list));
}

function getSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function getCurrentUser() {
  var session = getSession();
  if (!session) return null;
  var users = getUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === session.email) return users[i];
  }
  return null;
}

/* === Валидация (из шага 6) === */

var FIO_RE = /^[А-ЯЁа-яё-]+ [А-ЯЁа-яё-]+( [А-ЯЁа-яё-]+)?$/;
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var PASS_RE = /^(?=.*[A-Za-zА-Яа-яЁё])(?=.*\d).{8,}$/;

function showError(name, msg) {
  var el = document.querySelector('[data-error-for="' + name + '"]');
  if (el) el.textContent = msg;
}

function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach(function (el) { el.textContent = ''; });
}

/* === Маска телефона (из шага 6) === */

document.getElementById('phone').addEventListener('input', function () {
  var digits = this.value.replace(/\D/g, '');
  if (digits[0] === '7' || digits[0] === '8') digits = digits.slice(1);
  digits = digits.slice(0, 10);

  var out = '+7';
  if (digits.length > 0) out += '(' + digits.slice(0, 3);
  if (digits.length >= 3) out += ')-' + digits.slice(3, 6);
  if (digits.length >= 6) out += '-' + digits.slice(6, 8);
  if (digits.length >= 8) out += '-' + digits.slice(8, 10);

  this.value = out;
});

/* === Регистрация (из шага 6 + добавлено поле role) === */

document.getElementById('reg-form').addEventListener('submit', function (e) {
  e.preventDefault();
  clearErrors(this);
  document.getElementById('reg-success').textContent = '';

  var fio = document.getElementById('fio').value.trim();
  var phone = document.getElementById('phone').value.trim();
  var email = document.getElementById('email').value.trim();
  var password = document.getElementById('password').value;
  var password2 = document.getElementById('password2').value;
  var ok = true;

  if (!FIO_RE.test(fio)) {
    showError('fio', 'ФИО: кириллицей, 2–3 слова'); ok = false;
  }
  var PHONE_RE = /^\+7\(\d{3}\)-\d{3}-\d{2}-\d{2}$/;
  if (!PHONE_RE.test(phone)) {
    showError('phone', 'Введите номер полностью'); ok = false;
  }
  if (!EMAIL_RE.test(email)) {
    showError('email', 'Неверный формат e-mail'); ok = false;
  }
  if (!PASS_RE.test(password)) {
    showError('password', 'Минимум 8 символов, буквы и цифры'); ok = false;
  }
  if (password !== password2) {
    showError('password2', 'Пароли не совпадают'); ok = false;
  }

  var users = getUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) {
      showError('email', 'Этот e-mail уже занят'); ok = false; break;
    }
  }

  if (ok) {
    users.push({
      fio: fio,
      phone: phone,
      email: email,
      password: password,
      role: 'student'  // по умолчанию все студенты
    });
    saveUsers(users);
    document.getElementById('reg-success').textContent = 'Готово! Теперь войди';
    this.reset();
  }
});

/* === Вход (из шага 6) === */

document.getElementById('login-form').addEventListener('submit', function (e) {
  e.preventDefault();
  document.getElementById('login-error').textContent = '';

  var email = document.getElementById('login-email').value.trim();
  var password = document.getElementById('login-password').value;

  var users = getUsers();
  var found = null;
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) { found = users[i]; break; }
  }

  if (!found || found.password !== password) {
    document.getElementById('login-error').textContent = 'Неверный e-mail или пароль';
    return;
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify({ email: email }));
  renderApp();
});

/* === Выход === */

document.getElementById('logout-btn').addEventListener('click', function () {
  clearSession();
  renderApp();
});

/* === Форма заявки (студент) === */

document.getElementById('booking-form').addEventListener('submit', function (e) {
  e.preventDefault();
  clearErrors(this);
  document.getElementById('booking-success').textContent = '';

  var room = document.getElementById('room').value;
  var date = document.getElementById('booking-date').value;
  var pair = document.getElementById('pair').value;
  var goal = document.getElementById('goal').value.trim();
  var ok = true;

  if (!room) {
    showError('room', 'Выберите аудиторию'); ok = false;
  }
  if (!date) {
    showError('date', 'Выберите дату'); ok = false;
  } else {
    var today = new Date().toISOString().split('T')[0];
    if (date < today) {
      showError('date', 'Дата не может быть в прошлом'); ok = false;
    }
  }
  if (!pair) {
    showError('pair', 'Выберите пару'); ok = false;
  }
  if (!goal) {
    showError('goal', 'Укажите цель'); ok = false;
  }

  if (!ok) return;

  var user = getCurrentUser();
  var bookings = getBookings();
  
  var booking = {
    id: Date.now(),
    userEmail: user.email,
    userFio: user.fio,
    room: room,
    date: date,
    pair: parseInt(pair),
    goal: goal,
    status: 'new',
    reason: '',
    createdAt: new Date().toISOString()
  };

  bookings.push(booking);
  saveBookings(bookings);

  document.getElementById('booking-success').textContent = 'Заявка создана!';
  this.reset();
  renderBookings();
});

/* === Проверка конфликта (главная бизнес-логика) === */

function checkConflict(room, date, pair, excludeId) {
  var bookings = getBookings();
  for (var i = 0; i < bookings.length; i++) {
    var b = bookings[i];
    if (b.id === excludeId) continue;  // не сравниваем с собой
    if (b.status !== 'confirmed') continue;  // конфликтуют только подтверждённые
    if (b.room === room && b.date === date && b.pair === pair) {
      return b;  // нашли конфликт
    }
  }
  return null;
}

/* === Подтверждение заявки (админ) === */

function confirmBooking(id) {
  var bookings = getBookings();
  var booking = null;
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].id === id) { booking = bookings[i]; break; }
  }

  if (!booking || booking.status !== 'new') {
    alert('Заявка уже обработана');
    return;
  }

  // Проверяем конфликт
  var conflict = checkConflict(booking.room, booking.date, booking.pair, booking.id);
  if (conflict) {
    var dateFormatted = booking.date.split('-').reverse().join('.');
    alert(booking.room + ' уже занята на ' + dateFormatted + ', ' + booking.pair + ' пара');
    return;
  }

  booking.status = 'confirmed';
  saveBookings(bookings);
  renderBookings();
}

/* === Отклонение заявки (админ) === */

function rejectBooking(id) {
  var reasonInput = document.getElementById('reason-' + id);
  var reason = reasonInput ? reasonInput.value.trim() : '';

  if (!reason) {
    alert('Укажите причину отклонения');
    return;
  }

  var bookings = getBookings();
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].id === id) {
      bookings[i].status = 'rejected';
      bookings[i].reason = reason;
      break;
    }
  }

  saveBookings(bookings);
  renderBookings();
}

/* === Рендер списка заявок === */

function renderBookings() {
  var user = getCurrentUser();
  if (!user) return;

  var listEl = document.getElementById('bookings-list');
  var titleEl = document.getElementById('bookings-title');
  var bookings = getBookings();

  // Фильтруем заявки
  var filtered = [];
  if (user.role === 'admin') {
    filtered = bookings;  // админ видит все
    titleEl.textContent = 'Все заявки';
  } else {
    for (var i = 0; i < bookings.length; i++) {
      if (bookings[i].userEmail === user.email) {
        filtered.push(bookings[i]);
      }
    }
    titleEl.textContent = 'Мои заявки';
  }

  if (filtered.length === 0) {
    listEl.innerHTML = '<p>Заявок пока нет</p>';
    return;
  }

  var html = '<div class="bookings-grid">';
  for (var i = 0; i < filtered.length; i++) {
    var b = filtered[i];
    var dateFormatted = b.date.split('-').reverse().join('.');
    var statusClass = 'status-' + b.status;
    var statusText = b.status === 'new' ? 'Новая' : b.status === 'confirmed' ? 'Подтверждена' : 'Отклонена';

    html += '<div class="booking-card">';
    html += '<div class="booking-header">';
    html += '<span class="status ' + statusClass + '">' + statusText + '</span>';
    if (user.role === 'admin') {
      html += '<span class="booking-author"><strong>' + b.userFio + '</strong> (' + b.userEmail + ')</span>';
    }
    html += '</div>';
    html += '<div class="booking-info">';
    html += '<strong>Аудитория:</strong> ' + b.room + '<br>';
    html += '<strong>Дата:</strong> ' + dateFormatted + '<br>';
    html += '<strong>Пара:</strong> ' + b.pair + '<br>';
    html += '<strong>Цель:</strong> ' + b.goal;
    html += '</div>';

    if (b.status === 'rejected' && b.reason) {
      html += '<div class="reason"><strong>Причина:</strong> ' + b.reason + '</div>';
    }

    if (user.role === 'admin' && b.status === 'new') {
      html += '<div class="booking-actions">';
      html += '<button class="btn-success" onclick="confirmBooking(' + b.id + ')">Подтвердить</button>';
      html += '<input type="text" id="reason-' + b.id + '" placeholder="Причина отклонения">';
      html += '<button class="btn-danger" onclick="rejectBooking(' + b.id + ')">Отклонить</button>';
      html += '</div>';
    }

    html += '</div>';
  }
  html += '</div>';

  listEl.innerHTML = html;
}

/* === Рендер главного экрана === */

function renderApp() {
  var user = getCurrentUser();
  var authScreen = document.getElementById('auth-screen');
  var appScreen = document.getElementById('app-screen');
  var studentForm = document.getElementById('student-form-section');

  if (!user) {
    // Не вошёл — показываем авторизацию
    authScreen.hidden = false;
    appScreen.hidden = true;
    return;
  }

  // Вошёл — показываем приложение
  authScreen.hidden = true;
  appScreen.hidden = false;

  document.getElementById('user-name').textContent = user.fio;
  var roleEl = document.getElementById('user-role');
  roleEl.textContent = user.role === 'admin' ? 'Админ' : 'Студент';
  roleEl.className = 'role-badge role-' + user.role;

  // Студент видит форму заявки, админ — нет
  studentForm.hidden = user.role === 'admin';

  renderBookings();
}

/* === Инициализация === */

renderApp();
