export interface Owner {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address?: string | null;
}
export type OwnerRequest = Omit<Owner, 'id'>;

export interface Pet {
  id: number;
  name: string;
  species: string;
  breed?: string | null;
  birthDate?: string | null;
  weightKg?: number | null;
  ownerId: number;
  ownerName?: string | null;
}
export type PetRequest = Omit<Pet, 'id' | 'ownerName'>;

export interface Veterinarian {
  id: number;
  firstName: string;
  lastName: string;
  licenseNumber: string;
  specialty?: string | null;
  email: string;
}
export type VeterinarianRequest = Omit<Veterinarian, 'id'>;

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled';

export interface Appointment {
  id: number;
  scheduledAt: string;
  reason: string;
  status: AppointmentStatus;
  petId: number;
  petName?: string | null;
  veterinarianId: number;
  veterinarianName?: string | null;
}
export type AppointmentRequest = Omit<Appointment, 'id' | 'petName' | 'veterinarianName'>;

export interface MedicalRecord {
  id: number;
  date: string;
  diagnosis: string;
  treatment?: string | null;
  notes?: string | null;
  petId: number;
}
export type MedicalRecordRequest = Omit<MedicalRecord, 'id'>;

// US-301. La API es la tarea #240; ver docs/contratos-api-sprint-4.md.
export interface ClinicalEvolution {
  id: number;
  date: string;
  description: string;
  responsible: string;
  medicalRecordId: number;
  petId: number;
}
export type ClinicalEvolutionRequest = Omit<ClinicalEvolution, 'id' | 'petId'>;

// US-312. La API es la tarea #276; ver docs/contratos-api-sprint-4.md.
export interface ClinicalSummary {
  allergies: { description: string; notes?: string | null; date: string }[];
  history: { description: string; date: string }[];
  vaccines: { name: string; date: string }[];
  activeTreatments: { name: string; instructions: string; startDate: string }[];
  recentConsultations: { diagnosis: string; date: string }[];
}

// US-307. La API es la tarea #261; ver docs/contratos-api-sprint-4.md.
export type ProcedureType = 'Surgery' | 'Vaccination' | 'DentalCleaning' | 'Sterilization' | 'Other';

export interface Procedure {
  id: number;
  petId: number;
  veterinarianId: number;
  type: ProcedureType;
  name: string;
  date: string;
  notes?: string | null;
}

export type ProcedureRequest = Omit<Procedure, 'id' | 'petId'>;

// US-302. API: GET /api/pets/{petId}/vital-signs
export interface VitalSign {
  id: number;
  date: string;
  weightKg: number;
  temperatureC: number;
  heartRate: number;
  respiratoryRate: number;
  notes?: string | null;
  petId: number;
  medicalRecordId: number;
}

// US-303. API: GET /api/pets/{petId}/vaccinations
export interface Vaccination {
  id: number;
  vaccineName: string;
  applicationDate: string;
  lotNumber?: string | null;
  nextDoseDate?: string | null;
  notes?: string | null;
  petId: number;
  medicalRecordId?: number | null;
  veterinarianId?: number | null;
}

// US-305. API: GET /api/pets/{petId}/treatments
export interface Treatment {
  id: number;
  name: string;
  instructions: string;
  startDate: string;
  endDate?: string | null;
  petId: number;
  medicalRecordId: number;
}
export type TreatmentRequest = Omit<Treatment, 'id' | 'petId'>;

// US-311. Evento de la línea de tiempo del paciente.
export type TimelineEventType =
  | 'consultation'
  | 'evolution'
  | 'vaccination'
  | 'treatment'
  | 'vital-sign';

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  date: string;
  title: string;
  description?: string | null;
}
