import axios from 'axios';
const G = 'http://localhost:8080/api';

export const authAPI = {
  login:    d => axios.post(`${G}/auth/login`, d),
  register: d => axios.post(`${G}/auth/register`, d),
  users:    () => axios.get(`${G}/auth/users`),
};
export const patientAPI = {
  getAll:   (q) => axios.get(`${G}/patients${q ? `?search=${q}` : ''}`),
  getById:  id  => axios.get(`${G}/patients/${id}`),
  stats:    ()  => axios.get(`${G}/patients/stats/summary`),
  create:   d   => axios.post(`${G}/patients`, d),
  update:   (id,d) => axios.put(`${G}/patients/${id}`, d),
  delete:   id  => axios.delete(`${G}/patients/${id}`),
};
export const appointmentAPI = {
  getAll:   (p) => axios.get(`${G}/appointments${p ? '?'+new URLSearchParams(p) : ''}`),
  today:    ()  => axios.get(`${G}/appointments/stats/today`),
  byPatient:(id)=> axios.get(`${G}/appointments/patient/${id}`),
  create:   d   => axios.post(`${G}/appointments`, d),
  update:   (id,d)=> axios.put(`${G}/appointments/${id}`, d),
  cancel:   id  => axios.delete(`${G}/appointments/${id}`),
};
export const billingAPI = {
  getAll:   () => axios.get(`${G}/billing`),
  stats:    () => axios.get(`${G}/billing/stats/summary`),
  pay:      (id,d) => axios.put(`${G}/billing/${id}/pay`, d),
};
export const labAPI = {
  getAll:   () => axios.get(`${G}/laboratory`),
  stats:    () => axios.get(`${G}/laboratory/stats/summary`),
  create:   d  => axios.post(`${G}/laboratory`, d),
  update:   (id,d) => axios.put(`${G}/laboratory/${id}`, d),
};
export const recordsAPI = {
  getAll:     ()  => axios.get(`${G}/records`),
  byPatient:  id  => axios.get(`${G}/records/patient/${id}`),
  create:     d   => axios.post(`${G}/records`, d),
  update:     (id,d) => axios.put(`${G}/records/${id}`, d),
};
export const pharmacyAPI = {
  getPrescriptions: () => axios.get(`${G}/pharmacy`),
  getInventory:     () => axios.get(`${G}/pharmacy/inventory`),
  getLowStock:      () => axios.get(`${G}/pharmacy/inventory/low-stock`),
  createPrescription: d => axios.post(`${G}/pharmacy`, d),
  dispense:         id => axios.put(`${G}/pharmacy/${id}/dispense`),
  updateStock:      (id,d)=> axios.put(`${G}/pharmacy/inventory/${id}/stock`, d),
};
export const notificationAPI = {
  getAll:    () => axios.get(`${G}/notifications`),
  unread:    () => axios.get(`${G}/notifications?unread=true`),
  count:     () => axios.get(`${G}/notifications/count/unread`),
  markRead:  id => axios.put(`${G}/notifications/${id}/read`),
  markAll:   () => axios.put(`${G}/notifications/read/all`),
};
