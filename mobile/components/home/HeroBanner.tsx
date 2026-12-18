import { useEffect, useRef, useState } from 'react';
import {
  ImageBackground,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

type Promo = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
};

type HeroBannerProps = {
  promos: readonly Promo[];
};

export function HeroBanner({ promos }: HeroBannerProps) {
  const { width } = useWindowDimensions();
  const slideWidth = width - 24;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % promos.length;
        scrollRef.current?.scrollTo({
          x: next * slideWidth,
          animated: true,
        });
        return next;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, [promos.length, slideWidth]);

  return (
    <View className="mb-2">
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        snapToInterval={slideWidth}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const index = Math.round(
            event.nativeEvent.contentOffset.x / slideWidth,
          );
          setActiveIndex(index);
        }}>
        {promos.map((promo) => (
          <ImageBackground
            key={promo.id}
            source={{ uri: promo.image }}
            style={{ width: slideWidth, height: 170 }}
            imageStyle={{ borderRadius: 16 }}>
            <View className="flex-1 justify-end rounded-2xl bg-black/35 p-5">
              <Text className="text-2xl font-black text-white">
                {promo.title}
              </Text>
              <Text className="mt-1 text-sm font-medium text-white">
                {promo.subtitle}
              </Text>
            </View>
          </ImageBackground>
        ))}
      </ScrollView>
      <View className="absolute bottom-3 right-5 flex-row">
        {promos.map((promo, index) => (
          <View
            key={promo.id}
            className={`mx-0.5 h-1.5 rounded-full ${
              activeIndex === index ? 'w-5 bg-white' : 'w-1.5 bg-white/60'
            }`}
          />
        ))}
      </View>
    </View>
  );
}
