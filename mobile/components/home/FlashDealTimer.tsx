import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

type FlashDealTimerProps = {
  endsAt: Date | string | null | undefined;
};

function getValidEndTime(endsAt: FlashDealTimerProps['endsAt']) {
  if (!endsAt) return null;
  const date = endsAt instanceof Date ? endsAt : new Date(endsAt);
  const time = date.getTime();
  return Number.isFinite(time) ? date : null;
}

function getRemainingMilliseconds(endsAt: FlashDealTimerProps['endsAt']) {
  const validEnd = getValidEndTime(endsAt);
  return validEnd ? Math.max(0, validEnd.getTime() - Date.now()) : 0;
}

export function FlashDealTimer({ endsAt }: FlashDealTimerProps) {
  const validEnd = getValidEndTime(endsAt);
  const [remaining, setRemaining] = useState(() =>
    getRemainingMilliseconds(endsAt),
  );

  useEffect(() => {
    if (!validEnd) {
      setRemaining(0);
      return;
    }
    setRemaining(getRemainingMilliseconds(endsAt));
    const interval = setInterval(() => {
      setRemaining(getRemainingMilliseconds(endsAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [endsAt]);

  if (!validEnd) {
    return null;
  }

  if (remaining <= 0) {
    return (
      <View className="rounded-full bg-slate-100 px-3 py-2">
        <Text className="text-xs font-bold text-slate-600">Deal ended</Text>
      </View>
    );
  }

  const time = useMemo(() => {
    const totalSeconds = Math.floor(remaining / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    return [hours, minutes, seconds].map((part) =>
      String(part).padStart(2, '0'),
    );
  }, [remaining]);

  return (
    <View className="flex-row items-center">
      <Text className="mr-2 text-xs font-bold uppercase text-rose-600">
        Ends in
      </Text>
      {time.map((unit, index) => (
        <View key={index} className="flex-row items-center">
          {index > 0 && (
            <Text className="mx-1 font-bold text-slate-900">:</Text>
          )}
          <View className="rounded bg-slate-900 px-1.5 py-1">
            <Text className="text-xs font-bold text-white">{unit}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
