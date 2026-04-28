import React, { PropsWithChildren } from "react";

export default function DashboardFormat({ className, children }: PropsWithChildren<{ className?: string }>) {
    const childArray = React.Children.toArray(children);

    return (
        <div>
            <div className="h-full">
                <div className={`py-4 flex flex-col gap-6 flex-wrap sm:flex-row ${className} mx-auto max-w-7xl h-full`}>
                    {childArray.map((child, idx) => (
                        <div key={idx} className="flex-1 min-w-[250px]">
                            {child}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}