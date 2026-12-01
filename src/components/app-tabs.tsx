import { NativeTabs } from 'expo-router/unstable-native-tabs';

export default function AppTabs() {
    return (
        <NativeTabs>
            <NativeTabs.Trigger name="index">
                <NativeTabs.Trigger.Icon sf="house.fill" drawable="ic_menu_view" />
                <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>

            <NativeTabs.Trigger name="fridge">
                <NativeTabs.Trigger.Icon sf="refrigerator.fill" drawable="ic_menu_agenda" />
                <NativeTabs.Trigger.Label>Fridge</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>

            <NativeTabs.Trigger name="explore">
                <NativeTabs.Trigger.Icon sf="magnifyingglass" drawable="ic_menu_search" />
                <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
            </NativeTabs.Trigger>
        </NativeTabs>
    );
}