import axios from '../api/axios';

// Placeholder for future chat creation API
export const createChat = async (participants) => {
    // try {
    //     const response = await axios.post('/chats', { participants });
    //     return response.data;
    // } catch (error) {
    //     throw error.response?.data?.message || 'Failed to create chat';
    // }
};

export const deleteChats = async (chatIds) => {
    try {
        const response = await axios.post('/chats/delete', { chatIds });
        return response.data;
    } catch (error) {
        throw error.response?.data?.message || 'Failed to delete chats';
    }
};
