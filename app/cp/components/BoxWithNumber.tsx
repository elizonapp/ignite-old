import React from "react";

interface BoxWithNumberProps {
    label: string;
    text: string;
    number: number | string;
    numberPosition?: "left" | "right" | "middle";
    prefix?: string;
    suffix?: string;
    loading?: boolean;
    error?: boolean;
    onReload?: () => void | Promise<void>;
}

export default function BoxWithNumber({
    label,
    text,
    number,
    numberPosition = "left",
    prefix = "",
    suffix = "",
    loading = false,
    error = false,
    onReload,
}: BoxWithNumberProps) {
    let flexDirection = "flex-row";
    let contentAlign = "items-end text-right";
    let numberMargin = "mr-6";
    const numberAlign = "items-center"; // Center number vertically

    if (numberPosition === "right") {
        flexDirection = "flex-row-reverse";
        contentAlign = "items-start text-left";
        numberMargin = "ml-6";
    } else if (numberPosition === "middle") {
        flexDirection = "flex-row";
        contentAlign = "items-center text-center";
        numberMargin = "mx-6";
    }

    return (
        <div
            className={`flex ${flexDirection} rounded-2xl p-6 min-w-[260px] min-h-[192px]
            
            bg-gray-800/50
            backdrop-blur-md text-lg font-medium my-2 shadow-2xl 
            border border-gray-800/80
            transition-colors duration-300
            cursor-default
            `}
        >
            {numberPosition === "middle" ? (
            <div className="flex flex-col items-center justify-center flex-1">
                <span className="text-gray-200 text-lg font-semibold mb-2">{label}</span>
                <span className="text-5xl font-extrabold text-blue-400 drop-shadow-lg mb-2">
                {prefix}{number}{suffix}
                </span>
                <span className="text-gray-400 text-base">{text}</span>
            </div>
            ) : (
            <>
                <div className={`flex ${numberAlign} flex-shrink-0 ${numberMargin}`}>
                <span className="text-5xl font-extrabold text-blue-400 drop-shadow-lg">
                    {prefix}{number}{suffix}
                </span>
                </div>
                <div className={`flex flex-col justify-center ${contentAlign} flex-1`}>
                <span className="text-gray-200 text-lg font-semibold">{label}</span>
                <span className="text-gray-400 text-base">{text}</span>
                </div>
            </>
            )}
        </div>
    );
}
