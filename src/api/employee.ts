import { apiGet } from './client';

export const getEmployeeKeys = () => apiGet('/api/employee/keys');
export const getEmployeeUsage = () => apiGet('/api/employee/usage');
