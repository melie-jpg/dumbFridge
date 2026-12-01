import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

export default function FridgeIllustration() {
    return (
        <Svg width="100%" height={230} viewBox="0 0 280 230">
            <Ellipse cx="142" cy="214" rx="83" ry="9" fill="#BDD4BE" />
            <Circle cx="140" cy="115" r="96" fill="#EAF3E7" />
            <Path d="M37 67 l7 -10 7 10 -7 10Z M232 123 l7 -10 7 10 -7 10Z" fill="#80B791" />
            <Circle cx="219" cy="43" r="5" fill="#9DBDA3" />
            <Rect x="83" y="200" width="20" height="12" rx="4" fill="#294A39" />
            <Rect x="177" y="200" width="20" height="12" rx="4" fill="#294A39" />
            <Rect x="72" y="15" width="137" height="188" rx="18" fill="#254B36" />
            <Rect x="78" y="20" width="125" height="68" rx="12" fill="#6BA881" />
            <Rect x="78" y="93" width="125" height="104" rx="12" fill="#6BA881" />
            <Rect x="89" y="38" width="7" height="32" rx="3" fill="#E9F1DF" />
            <Rect x="89" y="110" width="7" height="45" rx="3" fill="#E9F1DF" />
            <Rect x="156" y="106" width="28" height="32" rx="3" fill="#FFF6DA" />
            <Circle cx="170" cy="106" r="4" fill="#E2AD55" />
            <Path d="M162 115 H176 M162 120 H174 M162 125 H172" stroke="#B6A684" strokeWidth="1.5" />
            <Path d="M154 48 C141 34 132 55 145 65 C158 78 174 49 160 45 Z" fill="#E99579" />
            <Path d="M153 48 Q149 35 159 32" stroke="#254B36" strokeWidth="3" fill="none" />
            <Path d="M159 39 Q172 26 176 38 Q169 46 159 39" fill="#254B36" />
        </Svg>
    );
}