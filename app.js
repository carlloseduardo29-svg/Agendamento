const form = document.querySelector('#booking-form');
const dateInput = document.querySelector('#date');
const timeSelect = document.querySelector('#time');
const message = document.querySelector('#form-message');
const bookingSection = document.querySelector('.booking-wrap');
const confirmation = document.querySelector('#confirmation');
const summary = document.querySelector('#summary');
const newBooking = document.querySelector('#new-booking');
const STORAGE_KEY = 'pata-companhia-agendamentos-v1';
const slots = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];

function readBookings() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function dateInLocalISO(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

dateInput.min = dateInLocalISO();

function updateSlots() {
  message.textContent = '';
  timeSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = true;
  timeSelect.append(placeholder);

  if (!dateInput.value) {
    placeholder.textContent = 'Escolha um dia primeiro';
    timeSelect.disabled = true;
    return;
  }

  const reserved = new Set(readBookings().filter(item => item.date === dateInput.value).map(item => item.time));
  const available = slots.filter(slot => !reserved.has(slot));
  if (!available.length) {
    placeholder.textContent = 'Sem horários disponíveis';
    timeSelect.disabled = true;
    message.textContent = 'Este dia já está completo. Escolha outra data para ver horários disponíveis.';
    return;
  }

  placeholder.textContent = 'Selecione um horário';
  available.forEach(slot => {
    const option = document.createElement('option');
    option.value = slot;
    option.textContent = slot;
    timeSelect.append(option);
  });
  timeSelect.disabled = false;
}

function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(year, month - 1, day));
}

dateInput.addEventListener('change', updateSlots);

form.addEventListener('submit', event => {
  event.preventDefault();
  message.textContent = '';
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const appointment = {
    tutor: String(data.get('tutor')).trim(),
    animal: String(data.get('animal')),
    pet: String(data.get('pet')).trim(),
    breed: String(data.get('breed')).trim(),
    service: String(data.get('service')),
    date: String(data.get('date')),
    time: String(data.get('time'))
  };

  if (!appointment.tutor || !appointment.pet) {
    message.textContent = 'Preencha seu nome e o nome do pet para continuar.';
    return;
  }
  if (appointment.date < dateInLocalISO()) {
    message.textContent = 'Escolha uma data a partir de hoje.';
    dateInput.min = dateInLocalISO();
    return;
  }

  const bookings = readBookings();
  if (bookings.some(item => item.date === appointment.date && item.time === appointment.time)) {
    message.textContent = 'Esse horário acabou de ser reservado. Escolha outro horário, por favor.';
    updateSlots();
    return;
  }

  bookings.push(appointment);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    message.textContent = 'Não foi possível salvar o agendamento neste dispositivo. Tente novamente.';
    return;
  }

  const fields = [
    ['Tutor(a)', appointment.tutor],
    ['Animal', appointment.animal],
    ['Nome do animal', appointment.pet],
    ['Raça', appointment.breed || 'Não informada'],
    ['Serviço', appointment.service],
    ['Data', formatDate(appointment.date)],
    ['Horário', appointment.time]
  ];
  summary.replaceChildren(...fields.map(([label, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  }));
  bookingSection.hidden = true;
  confirmation.hidden = false;
  confirmation.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

newBooking.addEventListener('click', () => {
  form.reset();
  updateSlots();
  confirmation.hidden = true;
  bookingSection.hidden = false;
  bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  document.querySelector('#tutor').focus({ preventScroll: true });
});
