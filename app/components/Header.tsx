import Image from "next/image";

export default function VPSHeader({productName, imageLink}: {productName?: string, imageLink?: string}) {
    return (
        <div className="relative w-full h-42 md:h-96 lg:h-112 shadow-xl bg-gray-900">
            <Image
            fill
            style={{ objectFit: "cover" }}
            alt="Network and server equipment"
            src={imageLink || "/network.jpg"}
            className="w-full h-full"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center bg-gray-900/60">
            <span className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-300">
                {productName
                    ? productName.split(/(®|™)/g).map((part, idx) =>
                        part === "®" || part === "™"
                            ? <sup key={idx} className="align-super text-xl">{part}</sup>
                            : part
                    )
                    : ''}
            </span>
            </div>
        </div>
    );

}

