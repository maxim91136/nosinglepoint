import { RootShell, siteMetadata } from "../RootShell";

export const metadata = siteMetadata;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell lang="en">{children}</RootShell>;
}
