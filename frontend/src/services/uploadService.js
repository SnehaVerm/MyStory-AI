import api from "./api.js";

export const uploadCharacterImage = async (image, consent) => {
  const formData = new FormData();

  formData.append("image", image);
  formData.append("consent", String(consent));

  const response = await api.post(
    "/upload/character",
    formData,
    {
      headers: {
        "Content-Type": undefined
      }
    }
  );

  return response.data;
};