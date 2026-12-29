import { Link } from "react-router-dom";
import {
    FiCheck,
    FiCheckCircle,
    FiClock,
    FiPackage,
    FiTruck,
    FiXCircle,
} from "react-icons/fi";

const ORDER_STEPS = [
    {
        key: "Pending",
        label: "Order Placed",
        subtext: "Awaiting confirmation",
        icon: FiClock,
    },
    {
        key: "Confirmed",
        label: "Confirmed",
        subtext: "Verified & preparing",
        icon: FiCheckCircle,
    },
    {
        key: "Shipped",
        label: "Shipped",
        subtext: "Out for delivery",
        icon: FiTruck,
    },
    {
        key: "Delivered",
        label: "Delivered",
        subtext: "Order completed",
        icon: FiPackage,
    },
];

const formatStepTime = (value) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getStepTimestamp = (stepKey, { status, createdAt, updatedAt, statusHistory }) => {
    if (Array.isArray(statusHistory) && statusHistory.length > 0) {
        for (let i = statusHistory.length - 1; i >= 0; i -= 1) {
            const entry = statusHistory[i];
            if (entry?.status === stepKey && entry?.updatedAt) {
                return formatStepTime(entry.updatedAt);
            }
        }
    }

    // Backward-compatible fallbacks for legacy orders without statusHistory
    if (stepKey === "Pending") {
        return formatStepTime(createdAt);
    }
    if (stepKey === status) {
        return formatStepTime(updatedAt);
    }
    return null;
};

function OrderStatusCycle({ status, createdAt, updatedAt, statusHistory = [] }) {
    const isCancelled = status === "Cancelled";
    const isDelivered = status === "Delivered";

    const timeCtx = { status, createdAt, updatedAt, statusHistory };

    if (isCancelled) {
        const placedTime = getStepTimestamp("Pending", timeCtx);
        const cancelledTime = getStepTimestamp("Cancelled", timeCtx);

        return (
            <div className="rounded-xl border border-rose-500/20 bg-neutral-950/70 p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                        Order Status Cycle
                    </span>
                    <span className="text-xs font-medium text-rose-400">
                        Cancelled
                    </span>
                </div>

                {/* Desktop horizontal 2-step cancelled cycle */}
                <div className="hidden sm:block">
                    <div className="relative mx-auto max-w-md">
                        <div
                            className="absolute top-5 right-1/4 left-1/4 h-0.5 bg-rose-500/60"
                            aria-hidden="true"
                        />
                        <div className="relative grid grid-cols-2 gap-4">
                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 text-neutral-950 shadow-md">
                                    <FiCheck size={18} strokeWidth={2.5} />
                                </div>
                                <p className="mt-2.5 text-sm font-semibold text-white">
                                    Order Placed
                                </p>
                                <p className="mt-0.5 text-xs text-neutral-400">
                                    Order received
                                </p>
                                {placedTime && (
                                    <p className="mt-1 text-[11px] font-medium text-neutral-500">
                                        {placedTime}
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-rose-500 bg-rose-500/15 text-rose-400 ring-4 ring-rose-500/15">
                                    <FiXCircle size={19} />
                                </div>
                                <p className="mt-2.5 text-sm font-semibold text-rose-300">
                                    Order Cancelled
                                </p>
                                <p className="mt-0.5 text-xs text-rose-400/80">
                                    This order was cancelled
                                </p>
                                {cancelledTime && (
                                    <p className="mt-1 text-[11px] font-medium text-neutral-500">
                                        {cancelledTime}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Mobile vertical cancelled cycle */}
                <div className="space-y-4 sm:hidden">
                    <div className="relative flex items-start gap-3.5">
                        <div
                            className="absolute top-9 bottom-[-1rem] left-[17px] w-0.5 bg-rose-500/60"
                            aria-hidden="true"
                        />
                        <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-neutral-950">
                            <FiCheck size={16} strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0 pt-0.5">
                            <p className="text-sm font-semibold text-white">Order Placed</p>
                            <p className="text-xs text-neutral-400">Order received</p>
                            {placedTime && (
                                <p className="mt-0.5 text-[11px] text-neutral-500">{placedTime}</p>
                            )}
                        </div>
                    </div>

                    <div className="relative flex items-start gap-3.5">
                        <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-rose-500 bg-rose-500/15 text-rose-400 ring-4 ring-rose-500/15">
                            <FiXCircle size={17} />
                        </div>
                        <div className="min-w-0 pt-0.5">
                            <p className="text-sm font-semibold text-rose-300">Order Cancelled</p>
                            <p className="text-xs text-rose-400/80">This order was cancelled</p>
                            {cancelledTime && (
                                <p className="mt-0.5 text-[11px] text-neutral-500">
                                    {cancelledTime}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-4 flex flex-col gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200 sm:flex-row sm:items-center sm:justify-between">
                    <span>This order has been cancelled and will not be shipped.</span>
                    <Link
                        to="/contact-us"
                        className="shrink-0 font-semibold text-amber-300 no-underline transition hover:text-amber-200"
                    >
                        Need help? Contact us
                    </Link>
                </div>
            </div>
        );
    }

    const foundIndex = ORDER_STEPS.findIndex((step) => step.key === status);
    const activeIndex = foundIndex >= 0 ? foundIndex : 0;
    const progressPercent = (activeIndex / (ORDER_STEPS.length - 1)) * 100;

    return (
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/70 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                    Order Status Cycle
                </span>
                <span
                    className={`text-xs font-medium ${
                        isDelivered ? "text-emerald-400" : "text-amber-300"
                    }`}
                >
                    Step {activeIndex + 1} of {ORDER_STEPS.length}
                </span>
            </div>

            {/* Desktop / Tablet horizontal 4-step progress tracker */}
            <div className="hidden sm:block">
                <div className="relative">
                    {/* Background connecting line */}
                    <div
                        className="absolute top-5 right-[12.5%] left-[12.5%] h-0.5 bg-neutral-800"
                        aria-hidden="true"
                    />
                    {/* Active progress line */}
                    <div
                        className="absolute top-5 right-[12.5%] left-[12.5%] h-0.5 overflow-hidden"
                        aria-hidden="true"
                    >
                        <div
                            className={`h-full transition-all duration-500 ${
                                isDelivered ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>

                    <div className="relative grid grid-cols-4 gap-2">
                        {ORDER_STEPS.map((step, index) => {
                            const Icon = step.icon;
                            const isCompleted = index < activeIndex || isDelivered;
                            const isCurrent = index === activeIndex && !isDelivered;
                            const stepTime =
                                index <= activeIndex
                                    ? getStepTimestamp(step.key, timeCtx)
                                    : null;

                            let circleClass =
                                "border-2 border-neutral-700 bg-neutral-950 text-neutral-500";
                            if (isCompleted) {
                                circleClass = isDelivered
                                    ? "bg-emerald-500 text-neutral-950 shadow-md shadow-emerald-500/20"
                                    : "bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/15";
                            } else if (isCurrent) {
                                circleClass =
                                    "bg-amber-500 text-neutral-950 ring-4 ring-amber-500/25 shadow-lg shadow-amber-500/20";
                            }

                            let labelClass = "text-neutral-500";
                            if (isCompleted) {
                                labelClass = isDelivered ? "text-emerald-300" : "text-white";
                            } else if (isCurrent) {
                                labelClass = "text-amber-300";
                            }

                            let subtextClass = "text-neutral-600";
                            if (isCompleted) {
                                subtextClass = "text-neutral-400";
                            } else if (isCurrent) {
                                subtextClass = "text-amber-200/80";
                            }

                            return (
                                <div
                                    key={step.key}
                                    className="flex flex-col items-center px-1 text-center"
                                >
                                    <div
                                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 ${circleClass}`}
                                    >
                                        {isCompleted ? (
                                            <FiCheck size={18} strokeWidth={2.5} />
                                        ) : (
                                            <Icon size={18} />
                                        )}
                                    </div>
                                    <p className={`mt-2.5 text-sm font-semibold ${labelClass}`}>
                                        {step.label}
                                    </p>
                                    <p className={`mt-0.5 text-xs ${subtextClass}`}>
                                        {step.subtext}
                                    </p>
                                    {stepTime && (
                                        <p className="mt-1 text-[11px] font-medium text-neutral-500">
                                            {stepTime}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Mobile vertical timeline */}
            <div className="space-y-4 sm:hidden">
                {ORDER_STEPS.map((step, index) => {
                    const Icon = step.icon;
                    const isLast = index === ORDER_STEPS.length - 1;
                    const isCompleted = index < activeIndex || isDelivered;
                    const isCurrent = index === activeIndex && !isDelivered;
                    const segmentFilled = index < activeIndex;
                    const stepTime =
                        index <= activeIndex ? getStepTimestamp(step.key, timeCtx) : null;

                    let circleClass =
                        "border-2 border-neutral-700 bg-neutral-950 text-neutral-500";
                    if (isCompleted) {
                        circleClass = isDelivered
                            ? "bg-emerald-500 text-neutral-950"
                            : "bg-amber-500 text-neutral-950";
                    } else if (isCurrent) {
                        circleClass =
                            "bg-amber-500 text-neutral-950 ring-4 ring-amber-500/25 shadow-lg shadow-amber-500/20";
                    }

                    let labelClass = "text-neutral-500";
                    if (isCompleted) {
                        labelClass = isDelivered ? "text-emerald-300" : "text-white";
                    } else if (isCurrent) {
                        labelClass = "text-amber-300";
                    }

                    let subtextClass = "text-neutral-600";
                    if (isCompleted) {
                        subtextClass = "text-neutral-400";
                    } else if (isCurrent) {
                        subtextClass = "text-amber-200/80";
                    }

                    return (
                        <div key={step.key} className="relative flex items-start gap-3.5">
                            {!isLast && (
                                <div
                                    className={`absolute top-9 bottom-[-1rem] left-[17px] w-0.5 transition-colors ${
                                        segmentFilled
                                            ? isDelivered
                                                ? "bg-emerald-500"
                                                : "bg-amber-500"
                                            : "bg-neutral-800"
                                    }`}
                                    aria-hidden="true"
                                />
                            )}
                            <div
                                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${circleClass}`}
                            >
                                {isCompleted ? (
                                    <FiCheck size={16} strokeWidth={2.5} />
                                ) : (
                                    <Icon size={16} />
                                )}
                            </div>
                            <div className="min-w-0 pt-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className={`text-sm font-semibold ${labelClass}`}>
                                        {step.label}
                                    </p>
                                    {isCurrent && (
                                        <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                                            Current
                                        </span>
                                    )}
                                </div>
                                <p className={`text-xs ${subtextClass}`}>{step.subtext}</p>
                                {stepTime && (
                                    <p className="mt-0.5 text-[11px] font-medium text-neutral-500">
                                        {stepTime}
                                    </p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default OrderStatusCycle;
