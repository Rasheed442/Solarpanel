import { Ionicons } from "@expo/vector-icons";
import React, { useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export function ManagerStreetChat() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      text: "Hello! How can I help you today?",
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState("");
  const slideAnim = useRef(new Animated.Value(400)).current;

  const openChat = () => {
    setIsChatOpen(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true
    }).start();
  };

  const closeChat = () => {
    Animated.timing(slideAnim, {
      toValue: 400,
      duration: 250,
      useNativeDriver: true
    }).start(() => setIsChatOpen(false));
  };

  const sendMessage = () => {
    if (!inputText.trim()) return;

    const newMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date()
    };

    setMessages([...messages, newMessage]);
    setInputText("");

    // Simulate support response
    setTimeout(() => {
      const supportResponse: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: "Thank you for your message. Our support team will assist you shortly.",
        isUser: false,
        timestamp: new Date()
      };
      setMessages((prev) => [...prev, supportResponse]);
    }, 1000);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <TouchableOpacity
        style={styles.chatButton}
        onPress={openChat}
        activeOpacity={0.8}
      >
        <Ionicons name="chatbubbles-outline" size={28} color="#00ff88" />
      </TouchableOpacity>

      {/* Chat Modal */}
      <Modal
        visible={isChatOpen}
        transparent
        animationType="none"
        onRequestClose={closeChat}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={closeChat}
          />
          <Animated.View
            style={[styles.chatContainer, { transform: [{ translateY: slideAnim }] }]}
          >
            <SafeAreaView style={styles.chatSafeArea} edges={["bottom"]}>
              {/* Chat Header */}
              <View style={styles.chatHeader}>
                <View style={styles.headerLeft}>
                  <View style={styles.headerIcon}>
                    <Ionicons name="headset-outline" size={24} color="#00ff88" />
                  </View>
                  <View>
                    <Text style={styles.headerTitle}>SAMBRO Support Chat</Text>
                    <Text style={styles.headerSubtitle}>Online • Typically replies instantly</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={closeChat} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color="#ffffff" />
                </TouchableOpacity>
              </View>

              {/* Chat Messages */}
              <View style={styles.messagesContainer}>
                {messages.map((message) => (
                  <View
                    key={message.id}
                    style={[
                      styles.messageWrapper,
                      message.isUser ? styles.userMessageWrapper : styles.supportMessageWrapper
                    ]}
                  >
                    <View
                      style={[
                        styles.messageBubble,
                        message.isUser ? styles.userBubble : styles.supportBubble
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          message.isUser ? styles.userMessageText : styles.supportMessageText
                        ]}
                      >
                        {message.text}
                      </Text>
                    </View>
                    <Text style={styles.messageTime}>
                      {message.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Chat Input */}
              <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={0}
              >
                <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Type your message..."
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={inputText}
                  onChangeText={setInputText}
                  multiline
                />
                <TouchableOpacity
                  style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
                  onPress={sendMessage}
                  disabled={!inputText.trim()}
                >
                  <Ionicons
                    name="send"
                    size={20}
                    color={inputText.trim() ? "#00ff88" : "rgba(255, 255, 255, 0.3)"}
                  />
                </TouchableOpacity>
              </View>
              </KeyboardAvoidingView>
            </SafeAreaView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  chatButton: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(0, 255, 136, 0.15)",
    borderWidth: 2,
    borderColor: "#00ff88",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
    shadowColor: "#00ff88",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)"
  },
  backdrop: {
    flex: 1
  },
  chatContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#0a0a0a",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    maxHeight: "80%"
  },
  chatSafeArea: {
    flex: 1
  },
  chatHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)"
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 255, 136, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  headerSubtitle: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    marginTop: 2
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center"
  },
  messagesContainer: {
    flex: 1,
    padding: 16,
    overflow: "hidden"
  },
  messageWrapper: {
    marginBottom: 16
  },
  userMessageWrapper: {
    alignItems: "flex-end"
  },
  supportMessageWrapper: {
    alignItems: "flex-start"
  },
  messageBubble: {
    maxWidth: "80%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16
  },
  userBubble: {
    backgroundColor: "#00ff88",
    borderBottomRightRadius: 4
  },
  supportBubble: {
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20
  },
  userMessageText: {
    color: "#000000"
  },
  supportMessageText: {
    color: "#ffffff"
  },
  messageTime: {
    color: "rgba(255, 255, 255, 0.4)",
    fontSize: 11,
    marginTop: 4
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
    backgroundColor: "#0a0a0a"
  },
  input: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#ffffff",
    fontSize: 14,
    maxHeight: 100,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 255, 136, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#00ff88"
  },
  sendButtonDisabled: {
    opacity: 0.5,
    borderColor: "rgba(255, 255, 255, 0.2)"
  }
});
