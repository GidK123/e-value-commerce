import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

type FlashDealTimerProps = {
  endsAt: Date;
};

function getRemainingMilliseconds(endsAt: Date) {
  return Math.max(0, endsAt.getTime() - Date.now());
}

export function FlashDealTimer({ endsAt }: FlashDealTimerProps) {
  const [remaining, setRemaining] = useState(() =>
    getRemainingMilliseconds(endsAt),
  );

  useEffect(() => {
    setRemaining(getRemainingMilliseconds(endsAt));
    const interval = setInterval(() => {
      setRemaining(getRemainingMilliseconds(endsAt));
    }, 1000);

    return () => clearInterval(interval);
  }, [endsAt]);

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
