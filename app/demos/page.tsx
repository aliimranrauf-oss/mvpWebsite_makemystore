import DemoPage from "@/components/demo-store/DemoPage";
export const dynamic = "force-dynamic";
export default function Page({ searchParams }: { searchParams: { biz?: string; lang?: string } }) {
  return <DemoPage admin={false} searchParams={searchParams} />;
}
