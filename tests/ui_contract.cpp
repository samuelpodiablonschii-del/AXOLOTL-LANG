#include "../Axolotl-UI.h"
#include <cassert>
#include <cmath>
#include <limits>
#include <string>
int main() {
    axolotl::ui::WidgetTree tree;
    axolotl::ui::Widget button;
    button.name = "save";
    button.label = "Save";
    button.type = axolotl::ui::WidgetType::Button;
    std::string error;
    assert(tree.upsert(button, &error));
    assert(tree.size() == 1);
    assert(tree.find("save") && tree.find("save")->label == "Save");
    button.x = 10;
    button.y = 10;
    button.width = 30;
    button.height = 20;
    button.zIndex = 1;
    button.focusable = true;
    button.tabIndex = 2;
    assert(tree.upsert(button, &error));
    axolotl::ui::Widget overlay = button;
    overlay.name = "overlay";
    overlay.label = "Overlay";
    overlay.zIndex = 5;
    overlay.enabled = false;
    overlay.tabIndex = 1;
    assert(tree.upsert(overlay, &error));
    assert(tree.hitTest(15, 15) && tree.hitTest(15, 15)->name == "save");
    assert(tree.hitTest(15, 15, false) && tree.hitTest(15, 15, false)->name == "overlay");
    overlay.noClip = true;
    assert(tree.upsert(overlay, &error));
    assert(tree.hitTest(15, 15, false) && tree.hitTest(15, 15, false)->name == "save");
    overlay.noClip = false;
    assert(tree.upsert(overlay, &error));
    assert(tree.hitTest(100, 100) == nullptr);
    assert(tree.hitTest(15, 15) == tree.hitTest(15, 15));
    const auto draw = tree.drawOrder();
    assert(draw.size() == 2 && draw.front()->name == "save" && draw.back()->name == "overlay");
    const auto focus = tree.focusOrder();
    assert(focus.size() == 1 && focus.front()->name == "save");
    assert(tree.nextFocusable("") && tree.nextFocusable("")->name == "save");
    assert(tree.nextFocusable("save") && tree.nextFocusable("save")->name == "save");
    assert(tree.nextFocusable("missing", true) && tree.nextFocusable("missing", true)->name == "save");
    // Labels and other presentation metadata are optional. A source-level
    // widget without a name receives an internal stable identity in the tree.
    axolotl::ui::Widget unnamedButton;
    unnamedButton.type = axolotl::ui::WidgetType::Button;
    unnamedButton.font.clear();
    unnamedButton.align.clear();
    assert(tree.upsert(unnamedButton, &error));
    const auto generatedName = tree.all().back().name;
    assert(!generatedName.empty() && generatedName.find("__axolotl_widget_") == 0);
    assert(tree.find(generatedName) && tree.find(generatedName)->label.empty());
    axolotl::ui::Widget unlabeledText;
    unlabeledText.name = "plain_text";
    unlabeledText.type = axolotl::ui::WidgetType::Text;
    assert(tree.upsert(unlabeledText, &error));
    assert(tree.find("plain_text") && tree.find("plain_text")->label.empty());
    error = "stale error";
    assert(tree.upsert(button, &error));
    assert(error.empty());
    assert(tree.erase(generatedName));
    assert(tree.erase("plain_text"));
    button.label = "Save changes";
    assert(tree.upsert(button, &error));
    assert(tree.size() == 2 && tree.find("save")->label == "Save changes");
    axolotl::ui::Widget invalid;
    invalid.type = static_cast<axolotl::ui::WidgetType>(255);
    assert(!tree.upsert(invalid, &error) && !error.empty());
    invalid.type = axolotl::ui::WidgetType::Container;
    invalid.name = "nan_geometry";
    invalid.label = "Invalid geometry";
    invalid.x = std::numeric_limits<double>::quiet_NaN();
    assert(!tree.upsert(invalid, &error));
    invalid.x = 0;
    invalid.padding = -1;
    assert(!tree.upsert(invalid, &error));
    invalid.padding = 0;
    invalid.fontSize = 0;
    assert(!tree.upsert(invalid, &error));
    invalid.fontSize = 1;
    invalid.minWidth = 10;
    invalid.maxWidth = 5;
    assert(!tree.upsert(invalid, &error));
    invalid.minWidth = 0;
    invalid.maxWidth = 100;
    invalid.joystickRadius = 0;
    assert(!tree.upsert(invalid, &error));
    invalid.joystickRadius = 48;
    invalid.joystickX = std::numeric_limits<double>::infinity();
    assert(!tree.upsert(invalid, &error));
    invalid.joystickX = 0;
    invalid.font = "comic";
    assert(!tree.upsert(invalid, &error));
    invalid.font = "sans";
    invalid.align = "middle";
    assert(!tree.upsert(invalid, &error));
    invalid.align = "left";
    invalid.focused = true;
    assert(!tree.upsert(invalid, &error));
    invalid.focused = false;
    invalid.type = static_cast<axolotl::ui::WidgetType>(255);
    assert(!tree.upsert(invalid, &error));
    axolotl::ui::Widget invalidOptions;
    invalidOptions.name = "duplicate_options";
    invalidOptions.type = axolotl::ui::WidgetType::Dropdown;
    invalidOptions.options = {
        "one", "one"
    }
    ;
    assert(!tree.upsert(invalidOptions, &error));
    axolotl::ui::EventQueue queue(2);
    assert(queue.push({
        "save", axolotl::ui::EventType::Click, "", "", "", 0
    }
    ));
    assert(queue.push({
        "save", axolotl::ui::EventType::Submit, "ok", "", "Enter", 0
    }
    ));
    assert(!queue.push({
        "save", axolotl::ui::EventType::Click, "", "", "", 0
    }
    ));
    auto first = queue.pop();
    auto second = queue.pop();
    assert(first && second && first->sequence < second->sequence);
    assert(queue.empty());
    axolotl::ui::Widget field;
    field.name = "username";
    field.label = "Username";
    field.type = axolotl::ui::WidgetType::TextField;
    field.value = "old";
    field.focusable = true;
    field.tabIndex = 3;
    assert(tree.upsert(field, &error));
    axolotl::ui::Widget choice;
    choice.name = "mode";
    choice.label = "Mode";
    choice.type = axolotl::ui::WidgetType::Dropdown;
    choice.options = {
        "basic", "advanced"
    }
    ;
    assert(tree.upsert(choice, &error));
    axolotl::ui::EventDispatcher dispatcher(3);
    assert(dispatcher.dispatch(tree, {
        "save", axolotl::ui::EventType::Click
    }
    ));
    auto click = dispatcher.pop();
    assert(click && click->type == axolotl::ui::EventType::Click && click->widgetName == "save");
    assert(dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Change, "new"
    }
    ));
    assert(tree.find("username")->value == "new");
    auto change = dispatcher.pop();
    assert(change && change->previousValue == "old" && change->value == "new");
    assert(dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Submit, "", "", "Enter"
    }
    ));
    auto submit = dispatcher.pop();
    assert(submit && submit->type == axolotl::ui::EventType::Submit);
    assert(change->sequence < submit->sequence);
    assert(!dispatcher.dispatch(tree, {
        "mode", axolotl::ui::EventType::Select, "unknown"
    }
    ));
    assert(tree.find("mode")->value.empty());
    assert(dispatcher.dispatch(tree, {
        "mode", axolotl::ui::EventType::Select, "advanced"
    }
    ));
    assert(tree.find("mode")->value == "advanced");
    auto selection = dispatcher.pop();
    assert(selection && selection->previousValue.empty() && selection->value == "advanced");
    assert(submit->sequence < selection->sequence);
    axolotl::ui::Widget slider;
    slider.name = "volume";
    slider.label = "Volume";
    slider.type = axolotl::ui::WidgetType::Slider;
    slider.minimum = 0;
    slider.maximum = 10;
    assert(tree.upsert(slider, &error));
    assert(dispatcher.dispatch(tree, {
        "volume", axolotl::ui::EventType::Change, "7.5"
    }
    ));
    assert(tree.find("volume")->value == "7.5");
    assert(dispatcher.pop());
    assert(!dispatcher.dispatch(tree, {
        "volume", axolotl::ui::EventType::Change, "11"
    }
    ));
    assert(!dispatcher.dispatch(tree, {
        "volume", axolotl::ui::EventType::Change, "nan"
    }
    ));
    assert(tree.find("volume")->value == "7.5");
    axolotl::ui::Widget range;
    range.name = "range";
    range.label = "Range";
    range.type = axolotl::ui::WidgetType::RangeSlider;
    range.minimum = 0;
    range.maximum = 100;
    assert(tree.upsert(range, &error));
    assert(dispatcher.dispatch(tree, {
        "range", axolotl::ui::EventType::Change, "20,80"
    }
    ));
    assert(dispatcher.pop());
    assert(!dispatcher.dispatch(tree, {
        "range", axolotl::ui::EventType::Change, "80,20"
    }
    ));
    assert(!dispatcher.dispatch(tree, {
        "range", axolotl::ui::EventType::Change, "20,101"
    }
    ));
    axolotl::ui::Widget checkbox;
    checkbox.name = "notifications";
    checkbox.label = "Notifications";
    checkbox.type = axolotl::ui::WidgetType::Checkbox;
    assert(tree.upsert(checkbox, &error));
    assert(dispatcher.dispatch(tree, {
        "notifications", axolotl::ui::EventType::Change, "ON"
    }
    ));
    assert(tree.find("notifications")->value == "true");
    auto enabledChange = dispatcher.pop();
    assert(enabledChange && enabledChange->value == "true");
    assert(dispatcher.dispatch(tree, {
        "notifications", axolotl::ui::EventType::Change, "OFF"
    }
    ));
    assert(tree.find("notifications")->value == "false");
    assert(dispatcher.pop());
    assert(!dispatcher.dispatch(tree, {
        "notifications", axolotl::ui::EventType::Change, "maybe"
    }
    ));
    assert(tree.find("notifications")->value == "false");
    axolotl::ui::Widget tabs;
    tabs.name = "pages";
    tabs.label = "Pages";
    tabs.type = axolotl::ui::WidgetType::Tabs;
    tabs.options = {
        "home", "settings"
    }
    ;
    assert(tree.upsert(tabs, &error));
    assert(!dispatcher.dispatch(tree, {
        "pages", axolotl::ui::EventType::Select, "missing"
    }
    ));
    assert(dispatcher.dispatch(tree, {
        "pages", axolotl::ui::EventType::Select, "settings"
    }
    ));
    assert(tree.find("pages")->value == "settings");
    assert(dispatcher.pop());
    assert(!dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Click
    }
    ));
    assert(!dispatcher.dispatch(tree, {
        "mode", axolotl::ui::EventType::Submit
    }
    ));
    assert(!dispatcher.dispatch(tree, {
        "missing", axolotl::ui::EventType::Change
    }
    ));
    tree.find("username")->enabled = false;
    assert(!dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Change, "blocked"
    }
    ));
    assert(tree.find("username")->value == "new");
    tree.find("username")->enabled = true;
    assert(dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Focus
    }
    ));
    assert(tree.find("username")->focused && tree.focusedName() == "username");
    assert(dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Blur
    }
    ));
    assert(!tree.find("username")->focused && tree.focusedName().empty());
    assert(dispatcher.pop() && dispatcher.pop() && dispatcher.empty());
    axolotl::ui::Widget secondField;
    secondField.name = "search";
    secondField.label = "Search";
    secondField.type = axolotl::ui::WidgetType::SearchField;
    secondField.focusable = true;
    secondField.tabIndex = 4;
    assert(tree.upsert(secondField, &error));
    assert(dispatcher.dispatch(tree, {
        "username", axolotl::ui::EventType::Focus
    }
    ));
    assert(dispatcher.pop());
    assert(dispatcher.dispatch(tree, {
        "search", axolotl::ui::EventType::Focus
    }
    ));
    assert(dispatcher.pop());
    assert(!tree.find("username")->focused);
    assert(tree.find("search")->focused && tree.focusedName() == "search");
    assert(tree.erase("search"));
    axolotl::ui::EventDispatcher bounded(1);
    assert(bounded.dispatch(tree, {
        "username", axolotl::ui::EventType::Change, "queued"
    }
    ));
    assert(!bounded.dispatch(tree, {
        "username", axolotl::ui::EventType::Change, "overflow"
    }
    ));
    assert(tree.find("username")->value == "queued");
    assert(bounded.pop());
    assert(tree.size() == 8);
    // The generated and plain-text widgets were already erased above.
    assert(tree.erase("overlay") && tree.erase("save") && tree.size() == 6);
    assert(tree.erase("username") && tree.erase("mode") && tree.erase("volume") &&
    tree.erase("range") && tree.erase("notifications") && tree.erase("pages") && tree.size() == 0);
    // Layout snapshots are deterministic and never mutate source declarations.
    axolotl::ui::WidgetTree layoutTree;
    axolotl::ui::Widget panel;
    panel.name = "panel";
    panel.label = "Panel";
    panel.type = axolotl::ui::WidgetType::Container;
    panel.x = 10;
    panel.y = 20;
    panel.width = 100;
    panel.height = 60;
    assert(layoutTree.upsert(panel, &error));
    axolotl::ui::Widget childA;
    childA.name = "child_a";
    childA.label = "A";
    childA.parent = "panel";
    childA.width = 10;
    childA.height = 5;
    childA.minWidth = childA.minHeight = 1;
    assert(layoutTree.upsert(childA, &error));
    axolotl::ui::Widget childB = childA;
    childB.name = "child_b";
    childB.label = "B";
    assert(layoutTree.upsert(childB, &error));
    axolotl::ui::Widget childC = childA;
    childC.name = "child_c";
    childC.label = "C";
    assert(layoutTree.upsert(childC, &error));
    axolotl::ui::LayoutSpec horizontal;
    horizontal.parent = "panel";
    horizontal.mode = axolotl::ui::LayoutMode::Horizontal;
    horizontal.gap = 5;
    horizontal.paddingLeft = 5;
    horizontal.paddingRight = 5;
    axolotl::ui::LayoutEngine::GeometryMap geometry;
    auto layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        horizontal
    }
    , geometry);
    assert(layoutResult.ok && layoutResult.placed == 3);
    assert(std::abs(geometry.at("child_a").x - 15.0) < 1e-9);
    assert(std::abs(geometry.at("child_b").x - 46.6666666667) < 1e-6);
    assert(std::abs(geometry.at("child_c").x - 78.3333333333) < 1e-6);
    assert(layoutTree.find("child_a")->x == 0);
    axolotl::ui::LayoutSpec grid;
    grid.parent = "panel";
    grid.mode = axolotl::ui::LayoutMode::Grid;
    grid.columns = 2;
    grid.gap = 4;
    layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        grid
    }
    , geometry);
    assert(layoutResult.ok && layoutResult.placed == 3);
    assert(geometry.at("child_a").x < geometry.at("child_b").x);
    assert(geometry.at("child_c").y < geometry.at("child_a").y);
    axolotl::ui::LayoutSpec invalidLayout;
    invalidLayout.parent = "missing";
    layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        invalidLayout
    }
    , geometry);
    assert(!layoutResult.ok);
    invalidLayout.parent = "panel";
    invalidLayout.mode = axolotl::ui::LayoutMode::Grid;
    invalidLayout.columns = 0;
    layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        invalidLayout
    }
    , geometry);
    assert(!layoutResult.ok);
    layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        horizontal, horizontal
    }
    , geometry);
    assert(!layoutResult.ok);
    axolotl::ui::Widget nested;
    nested.name = "nested";
    nested.label = "Nested";
    nested.parent = "panel";
    nested.width = 40;
    nested.height = 20;
    nested.minWidth = nested.minHeight = 1;
    assert(layoutTree.upsert(nested, &error));
    axolotl::ui::Widget nestedChild;
    nestedChild.name = "nested_child";
    nestedChild.label = "Nested child";
    nestedChild.parent = "nested";
    nestedChild.width = 10;
    nestedChild.height = 5;
    nestedChild.minWidth = nestedChild.minHeight = 1;
    assert(layoutTree.upsert(nestedChild, &error));
    axolotl::ui::LayoutSpec outer;
    outer.parent = "panel";
    outer.mode = axolotl::ui::LayoutMode::Vertical;
    outer.horizontal = axolotl::ui::LayoutAlign::Start;
    outer.vertical = axolotl::ui::LayoutAlign::Start;
    axolotl::ui::LayoutSpec inner;
    inner.parent = "nested";
    inner.mode = axolotl::ui::LayoutMode::Horizontal;
    layoutResult = axolotl::ui::LayoutEngine::apply(layoutTree, {
        inner, outer
    }
    , geometry);
    assert(layoutResult.ok && geometry.at("nested_child").x >= geometry.at("nested").x);
    assert(geometry.at("nested_child").y >= geometry.at("nested").y);
    // Hierarchy validation rejects dangling parents and non-container
    // parents even when no explicit layout has been attached.
    axolotl::ui::WidgetTree orphanTree;
    axolotl::ui::Widget orphan;
    orphan.name = "orphan";
    orphan.label = "Orphan";
    orphan.parent = "missing";
    assert(orphanTree.upsert(orphan, &error));
    assert(!orphanTree.validateHierarchy(&error));
    assert(error == "widget parent does not exist");
    layoutResult = axolotl::ui::LayoutEngine::apply(orphanTree, {
    }
    , geometry);
    assert(!layoutResult.ok && layoutResult.error == "widget parent does not exist");
    axolotl::ui::WidgetTree invalidParentTree;
    axolotl::ui::Widget textParent;
    textParent.name = "text_parent";
    textParent.label = "Text parent";
    textParent.type = axolotl::ui::WidgetType::Text;
    assert(invalidParentTree.upsert(textParent, &error));
    axolotl::ui::Widget childOfText;
    childOfText.name = "child_of_text";
    childOfText.label = "Child";
    childOfText.parent = "text_parent";
    assert(invalidParentTree.upsert(childOfText, &error));
    assert(!invalidParentTree.validateHierarchy(&error));
    assert(error == "widget parent is not a layout container");
    axolotl::ui::WidgetTree cyclicTree;
    axolotl::ui::Widget cycleA;
    cycleA.name = "cycle_a";
    cycleA.label = "Cycle A";
    cycleA.parent = "cycle_b";
    assert(cyclicTree.upsert(cycleA, &error));
    axolotl::ui::Widget cycleB;
    cycleB.name = "cycle_b";
    cycleB.label = "Cycle B";
    cycleB.parent = "cycle_a";
    assert(cyclicTree.upsert(cycleB, &error));
    axolotl::ui::LayoutSpec cycleLayout;
    cycleLayout.parent = "cycle_a";
    cycleLayout.mode = axolotl::ui::LayoutMode::Vertical;
    assert(!cyclicTree.validateHierarchy(&error));
    assert(error == "cyclic widget parent hierarchy");
    layoutResult = axolotl::ui::LayoutEngine::apply(cyclicTree, {
    }
    , geometry);
    assert(!layoutResult.ok && layoutResult.error == "cyclic widget parent hierarchy");
    layoutResult = axolotl::ui::LayoutEngine::apply(cyclicTree, {
        cycleLayout
    }
    , geometry);
    assert(!layoutResult.ok);
    axolotl::ui::WidgetTree joystickTree;
    axolotl::ui::Widget joystick;
    joystick.name = "movement";
    joystick.label = "Movement";
    joystick.type = axolotl::ui::WidgetType::Joystick;
    assert(joystickTree.upsert(joystick, &error));
    axolotl::ui::EventDispatcher joystickEvents;
    assert(joystickEvents.dispatch(joystickTree,
    {
        "movement", axolotl::ui::EventType::Drag, "0.75,-0.5"
    }
    ));
    assert(std::abs(joystickTree.find("movement")->joystickX - 0.75) < 1e-9);
    assert(std::abs(joystickTree.find("movement")->joystickY + 0.5) < 1e-9);
    assert(joystickTree.find("movement")->joystickActive);
    assert(!joystickEvents.dispatch(joystickTree,
    {
        "movement", axolotl::ui::EventType::Drag, "1.5,0"
    }
    ));
    assert(joystickEvents.dispatch(joystickTree,
    {
        "movement", axolotl::ui::EventType::DragEnd
    }
    ));
    assert(!joystickTree.find("movement")->joystickActive);
    assert(joystickTree.find("movement")->joystickX == 0.0);
    assert(joystickTree.find("movement")->joystickY == 0.0);
}
