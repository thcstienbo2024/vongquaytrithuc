export enum QuestionLevel {
  RECOGNITION = 'Nhận biết',
  COMPREHENSION = 'Thông hiểu',
  APPLICATION = 'Vận dụng',
  ADVANCED_APPLICATION = 'Vận dụng cao',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'Trắc nghiệm',
  TRUE_FALSE = 'Đúng/Sai',
}

export interface Question {
  id: string;
  content: string;
  level: QuestionLevel;
  type: QuestionType;
  options?: string[];
  answer: string;
  explanation?: string;
  timeLimit?: number; // in seconds
}

export interface QuestionBank {
  id: string;
  name: string;
  subject: string;
  grade?: string;
  createdAt: string;
  questions: Question[];
}

export interface Student {
  id: string;
  name: string;
  score: number;
}

export interface ClassData {
  id: string;
  name: string;
  students: Student[];
}

export interface GameSession {
  id: string;
  classId: string;
  questions: Question[];
  usedQuestionIds: string[];
  usedStudentIds: string[];
  scores: Record<string, number>;
}
