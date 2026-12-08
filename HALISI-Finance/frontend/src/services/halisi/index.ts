import * as mock from './mock';
import * as client from './client';
export * from './types';
const useMock = (process.env.EXPO_PUBLIC_USE_MOCK || 'true').toLowerCase() !== 'false';
export const enroll = useMock ? mock.enroll : client.enroll;
export const verify = useMock ? mock.verify : client.verify;
export const assessCredit = useMock ? mock.assessCredit : client.assessCredit;
export const setMockScenario = mock.setMockScenario;
