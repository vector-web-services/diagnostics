import { addDays, subDays, subHours } from 'date-fns';

export type UserRole = 'parent' | 'specialist' | 'concierge' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Child {
  id: string;
  parentId: string;
  firstName: string;
  lastName: string;
  dob: string;
  diagnosis: string;
  stage: 'Initial' | 'Assessment' | 'Treatment' | 'Maintenance';
  avatar?: string;
}

export interface Document {
  id: string;
  childId: string;
  name: string;
  type: 'pdf' | 'jpg' | 'doc';
  category: 'Medical Records' | 'Lab Results' | 'Prescriptions' | 'Reports';
  date: string;
  size: string;
  status: 'Reviewed' | 'Pending';
}

export interface LabTest {
  id: string;
  childId: string;
  name: string;
  status: 'Pending' | 'Booked' | 'Completed' | 'Cancelled';
  date?: string;
  price: number;
}

export const CURRENT_USER: User = {
  id: 'u1',
  name: 'Sarah Miller',
  email: 'sarah.miller@example.com',
  role: 'parent',
  avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150'
};

export const MOCK_USERS: User[] = [
  CURRENT_USER,
  {
    id: 's1',
    name: 'Dr. Emily Chen',
    email: 'dr.chen@clinic.com',
    role: 'specialist',
    avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=150'
  },
  {
    id: 'co1',
    name: 'Concierge User',
    email: 'concierge@portal.com',
    role: 'concierge',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150'
  },
  {
    id: 'a1',
    name: 'Admin User',
    email: 'admin@portal.com',
    role: 'admin',
    avatar: 'https://github.com/shadcn.png'
  }
];

export const MOCK_CHILDREN: Child[] = [
  {
    id: 'c1',
    parentId: 'u1',
    firstName: 'Leo',
    lastName: 'Miller',
    dob: '2018-05-15',
    diagnosis: 'ASD Level 1',
    stage: 'Treatment',
    avatar: 'https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?auto=format&fit=crop&q=80&w=150'
  },
  {
    id: 'c2',
    parentId: 'u1',
    firstName: 'Maya',
    lastName: 'Miller',
    dob: '2020-08-22',
    diagnosis: 'Pending Assessment',
    stage: 'Assessment',
    avatar: 'https://images.unsplash.com/photo-1519238263496-63219450a9d6?auto=format&fit=crop&q=80&w=150'
  }
];

export const MOCK_DOCUMENTS: Document[] = [
  {
    id: 'd1',
    childId: 'c1',
    name: 'Initial_Assessment_Report.pdf',
    type: 'pdf',
    category: 'Reports',
    date: subDays(new Date(), 2).toISOString(),
    size: '2.4 MB',
    status: 'Reviewed'
  },
  {
    id: 'd2',
    childId: 'c1',
    name: 'Blood_Work_Results_Jan.pdf',
    type: 'pdf',
    category: 'Lab Results',
    date: subDays(new Date(), 10).toISOString(),
    size: '1.1 MB',
    status: 'Reviewed'
  },
  {
    id: 'd3',
    childId: 'c1',
    name: 'School_IEP_2024.docx',
    type: 'doc',
    category: 'Medical Records',
    date: subDays(new Date(), 15).toISOString(),
    size: '540 KB',
    status: 'Pending'
  }
];

export const MOCK_LAB_TESTS: LabTest[] = [
  {
    id: 't1',
    childId: 'c1',
    name: 'Comprehensive Metabolic Panel',
    status: 'Completed',
    date: subDays(new Date(), 10).toISOString(),
    price: 150.00
  },
  {
    id: 't2',
    childId: 'c1',
    name: 'OAT (Organic Acids Test)',
    status: 'Booked',
    date: addDays(new Date(), 5).toISOString(),
    price: 299.00
  },
  {
    id: 't3',
    childId: 'c1',
    name: 'Food Sensitivity Panel',
    status: 'Pending',
    price: 199.00
  }
];

export const MOCK_TIMELINE = [
  {
    id: 'tl1',
    childId: 'c1',
    title: 'Consultation Completed',
    description: 'Follow-up with Dr. Chen regarding diet changes.',
    date: subHours(new Date(), 4).toISOString(),
    type: 'consultation'
  },
  {
    id: 'tl2',
    childId: 'c1',
    title: 'New Document Uploaded',
    description: 'School IEP 2024 was uploaded by Parent.',
    date: subDays(new Date(), 2).toISOString(),
    type: 'document'
  },
  {
    id: 'tl3',
    childId: 'c1',
    title: 'Lab Test Results Ready',
    description: 'Results for Comprehensive Metabolic Panel are available.',
    date: subDays(new Date(), 10).toISOString(),
    type: 'lab'
  }
];
