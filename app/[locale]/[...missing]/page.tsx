import { notFound } from "next/navigation";

/** Any unknown address shows the 404 page of the language. */
export default function MissingPage() {
    notFound();
}
