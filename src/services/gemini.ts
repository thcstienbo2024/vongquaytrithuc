import { GoogleGenAI, Type } from "@google/genai";
import { Question, QuestionLevel, QuestionType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const generateQuestionsFromContent = async (
  content: string,
  count: number = 20,
  levels: QuestionLevel[] = Object.values(QuestionLevel),
  defaultTimeLimit: number = 20,
  fileData?: string // base64 string
): Promise<Question[]> => {
  const model = "gemini-3.1-pro-preview";
  
  const parts: any[] = [
    { text: `
      Dựa trên nội dung bài học sau đây, hãy tạo ra ${count} câu hỏi ôn tập cho học sinh THCS.
      Yêu cầu:
      1. Phân bổ đều các mức độ: ${levels.join(', ')}.
      2. CHỈ tạo 2 loại câu hỏi: 'Trắc nghiệm' (4 đáp án A, B, C, D) và 'Đúng/Sai'. 
      3. TUYỆT ĐỐI KHÔNG tạo bất kỳ loại câu hỏi nào khác như: Tự luận, Câu hỏi ngắn, Điền vào chỗ trống...
      4. Đối với câu hỏi Đúng/Sai, trường 'options' phải để trống hoặc null, và 'answer' phải là 'Đúng' hoặc 'Sai'.
      5. Nội dung phải bám sát kiến thức trọng tâm.
      6. Ngôn ngữ tiếng Việt trong sáng, dễ hiểu.
      7. Thời gian trả lời mặc định cho mỗi câu hỏi là ${defaultTimeLimit} giây.
      8. QUAN TRỌNG: Đối với các môn học có công thức (Toán, Lý, Hóa...), các công thức PHẢI được viết dưới dạng chuẩn LaTeX, sử dụng ký hiệu $ cho công thức trong dòng và $$ cho công thức khối.

      Nội dung bài học:
      ${content}
    `}
  ];

  if (fileData) {
    const base64Data = fileData.split(',')[1] || fileData;
    const mimeType = fileData.split(';')[0].split(':')[1] || 'image/jpeg';
    parts.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING, description: "Nội dung câu hỏi" },
            level: { 
              type: Type.STRING, 
              enum: Object.values(QuestionLevel),
              description: "Mức độ câu hỏi" 
            },
            type: { 
              type: Type.STRING, 
              enum: Object.values(QuestionType),
              description: "Loại câu hỏi" 
            },
            options: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "Các phương án (nếu là trắc nghiệm)" 
            },
            answer: { type: Type.STRING, description: "Đáp án đúng" },
            explanation: { type: Type.STRING, description: "Giải thích đáp án" },
            timeLimit: { type: Type.NUMBER, description: "Thời gian trả lời (giây)" }
          },
          required: ["content", "level", "type", "answer"]
        }
      }
    }
  });

  try {
    const questions = JSON.parse(response.text || "[]") as any[];
    return questions.map((q, index) => ({
      ...q,
      id: `q-${Date.now()}-${index}`
    }));
  } catch (error) {
    console.error("Error parsing Gemini response:", error);
    return [];
  }
};

export const summarizeContent = async (content: string, fileData?: string): Promise<string> => {
  const model = "gemini-3.1-pro-preview";
  const prompt = `Hãy tóm tắt các kiến thức chính và trích xuất các khái niệm quan trọng từ nội dung bài học sau đây dành cho học sinh THCS. QUAN TRỌNG: Nếu có công thức, hãy viết chúng ở dạng chuẩn LaTeX ($ cho nội dung trong dòng, $$ cho khối): \n\n${content}`;
  
  const parts: any[] = [{ text: prompt }];

  if (fileData) {
    const base64Data = fileData.split(',')[1] || fileData;
    const mimeType = fileData.split(';')[0].split(':')[1] || 'image/jpeg';
    parts.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model,
    contents: { parts }
  });
  
  return response.text || "";
};

export const extractTextFromBlob = async (base64Data: string, mimeType: string): Promise<string> => {
  const model = "gemini-3.1-pro-preview";
  const prompt = "Hãy trích xuất toàn bộ văn bản từ tệp này. Nếu là danh sách tên người, hãy trả về danh sách tên, mỗi tên một dòng. Không thêm bất kỳ lời giải thích nào khác.";
  
  const cleanBase64 = base64Data.split(',')[1] || base64Data;
  
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        { text: prompt },
        {
          inlineData: {
            data: cleanBase64,
            mimeType: mimeType
          }
        }
      ]
    }
  });
  
  return response.text || "";
};
