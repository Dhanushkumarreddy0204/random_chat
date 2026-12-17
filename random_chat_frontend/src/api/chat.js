import axios from '../api/axios';

export const deleteChats = async (chatIds) => {
    try {
        const response = await axios.post('/chats/delete', { chatIds });
        return response.data;
    } catch (error) {
        throw error.response?.data?.message || 'Failed to delete chats';
    }
};
