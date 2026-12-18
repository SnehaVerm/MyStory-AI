import api from "./api.js";

export const generateStory = async (characterData) => {
  const response = await api.post(
    "/story/generate",
    characterData
  );
  return response.data;
};

export const getMyStories = async () => {
  const response = await api.get("/story/my-stories");
  return response.data;
};

export const getStoryById = async (id) => {
  const response = await api.get(`/story/${id}`);
  return response.data;
};

export const deleteStory = async (id) => {
  const response = await api.delete(`/story/${id}`);
  return response.data;
};
// Generate illustration for a specific story page
export const generatePageImage = async (storyId, pageNumber) => {
  const response = await api.post(
    `/story/${storyId}/pages/${pageNumber}/image`,
    {},
    {
      timeout: 180000
    }
  );

  return response.data;
};
// Retrieve private personalized illustration
export const getPrivatePageImage = async (
  storyId,
  pageNumber
) => {
  const response = await api.get(
    `/story/${storyId}/pages/${pageNumber}/illustration`,
    {
      responseType: "blob",
      timeout: 60000
    }
  );

  return response.data;
};