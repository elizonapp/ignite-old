import Image from "next/image";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";

export default function NotFoundPage() {
    return (
        <div>
            <Navbar />

            <div className="relative w-full h-screen flex items-center justify-center">
                <Image
                    src="/not-found.png"
                    alt="Page Not Found"
                    fill
                    style={{ objectFit: "cover" }}
                    className="z-0"
                    priority
                />
                <div className="absolute inset-0 bg-black opacity-60 z-10" />
                <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
                    <h1 className="text-white text-4xl font-bold">404 - Seite nicht gefunden</h1>
                    <p className="text-white mt-4">Entschuldigung, die von Ihnen gesuchte Seite existiert nicht.</p>
                </div>
            </div>

            <Footer />
        </div>
    );
}
