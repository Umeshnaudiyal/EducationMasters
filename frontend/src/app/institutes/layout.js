import { InstitutesDirectoryProvider } from '@/components/InstitutesDirectoryContext';

export default function InstitutesLayout({ children }) {
  return <InstitutesDirectoryProvider>{children}</InstitutesDirectoryProvider>;
}
