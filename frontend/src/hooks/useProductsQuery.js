import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const fetchProductsApi = async () => {
  const token = localStorage.getItem('nexus_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
  const res = await fetch('/api/products', { headers });
  if (!res.ok) {
    throw new Error('Failed to fetch products');
  }
  const json = await res.json();
  return json.data || [];
};

export const useProductsQuery = (options = {}) => {
  return useQuery({
    queryKey: ['products'],
    queryFn: fetchProductsApi,
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 15,
    ...options
  });
};

export const useInvalidateProducts = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['products'] });
};
