#include <cstdio>
#include <string>
#include <string_view>
#include <source_location>
#include <typeinfo>

template <typename T>
constexpr std::string_view signature() {
  return std::source_location::current().function_name();
}

struct Meter {
  int v;
};

int main() {
  std::printf("sig=%s\n", std::string(signature<Meter>()).c_str());
  std::printf("type=%s\n", typeid(Meter).name());
  return 0;
}
