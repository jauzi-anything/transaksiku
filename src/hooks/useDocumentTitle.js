import { useEffect } from 'react';

const BASE = 'Transaksiku';

/** Sets the tab title; pass nothing for the product's default title. */
export const useDocumentTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} · Transfer dan catatan transaksi pribadi`;
  }, [title]);
};
